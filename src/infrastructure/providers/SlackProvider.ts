import { WebClient } from '@slack/web-api';
import { BaseContentProvider } from './BaseContentProvider.js';
import {
  ExternalContent,
  ContentExtractionOptions,
  ContentSource,
  ContentExtractionError,
} from '../../domain/index.js';

interface SlackMessage {
  type: string;
  user?: string;
  text: string;
  ts: string;
  thread_ts?: string;
  reply_count?: number;
  reply_users?: string[];
  reactions?: Array<{
    name: string;
    users: string[];
    count: number;
  }>;
  attachments?: Array<{
    title?: string;
    text?: string;
    fallback: string;
  }>;
  blocks?: unknown[];
}

interface SlackChannel {
  id: string;
  name: string;
  is_channel: boolean;
  is_private: boolean;
  is_archived: boolean;
  topic?: { value: string };
  purpose?: { value: string };
}

/**
 * Proveedor de contenido para Slack
 * Extrae información de hilos de conversación de Slack
 */
export class SlackProvider extends BaseContentProvider {
  readonly name = 'slack';
  readonly source = ContentSource.SLACK;

  private client: WebClient;

  // Patrón para URLs de Slack archivadas
  // Ejemplo: https://company.slack.com/archives/C123456/p1234567890123456
  private readonly slackPattern = /^https?:\/\/[^\/]+\.slack\.com\/archives\/([A-Z0-9]+)\/p(\d+)/i;

  constructor(token?: string) {
    super();
    this.client = new WebClient(token || process.env.SLACK_TOKEN || '');
  }

  canHandle(url: string): boolean {
    return this.slackPattern.test(url);
  }

  async extract(url: string, _options?: ContentExtractionOptions): Promise<ExternalContent> {
    try {
      const parsedUrl = this.parseSlackUrl(url);
      if (!parsedUrl) {
        throw new ContentExtractionError(url, 'Invalid Slack URL format');
      }

      const { channelId, threadTs } = parsedUrl;

      // Get channel info
      const channelResult = await this.getChannelInfo(channelId);
      if (!channelResult.ok) {
        throw new ContentExtractionError(
          url,
          channelResult.error || `Channel not found: ${channelId}`
        );
      }
      const channelInfo = channelResult.channel;

      // Get messages (thread or channel history)
      const messages = await this.getMessages(channelId, threadTs);

      if (messages.length === 0) {
        throw new ContentExtractionError(url, 'Message not found');
      }

      // Get unique user IDs from messages
      const userIds = [...new Set(messages.map(m => m.user).filter((u): u is string => !!u))];

      // Get user info for all participants
      const users = await this.getUsersInfo(userIds);

      // Build structured content
      const content = this.buildContent(channelInfo, messages, users, threadTs);

      return this.createContent(
        `${channelId}-${threadTs}`,
        url,
        `Slack: #${channelInfo.name}`,
        JSON.stringify(content, null, 2),
        {
          channelId,
          threadTs,
          messageCount: messages.length,
          participantCount: users.size,
          isThread: messages.length > 1 || (messages[0]?.reply_count || 0) > 0,
          channel: {
            id: channelInfo.id,
            name: channelInfo.name,
            isPrivate: channelInfo.is_private,
            isArchived: channelInfo.is_archived,
          },
        }
      );
    } catch (error) {
      if (error instanceof ContentExtractionError) {
        throw error;
      }

      // Handle Slack API errors
      const slackError = error as any;
      if (slackError.data?.error) {
        throw new ContentExtractionError(url, slackError.data.error);
      }

      throw new ContentExtractionError(
        url,
        error instanceof Error ? error.message : 'Unknown error'
      );
    }
  }

  private parseSlackUrl(url: string): { channelId: string; threadTs: string } | null {
    const match = url.match(this.slackPattern);
    if (!match) return null;

    const channelId = match[1];
    const tsPart = match[2];

    // Convert timestamp from URL format (p1234567890123456) to Slack API format (1234567890.123456)
    const threadTs = tsPart.length > 6 ? `${tsPart.slice(0, -6)}.${tsPart.slice(-6)}` : tsPart;

    return { channelId, threadTs };
  }

  private async getChannelInfo(
    channelId: string
  ): Promise<{ ok: true; channel: SlackChannel } | { ok: false; error: string }> {
    try {
      const response: any = await this.client.conversations.info({
        channel: channelId,
      });

      if (!response.ok) {
        return { ok: false, error: response.error || 'Unknown error' };
      }

      if (!response.channel) {
        return { ok: false, error: 'Channel not found' };
      }

      return { ok: true, channel: response.channel as SlackChannel };
    } catch (error: any) {
      return { ok: false, error: error.data?.error || error.message || 'Unknown error' };
    }
  }

  private async getMessages(channelId: string, threadTs: string): Promise<SlackMessage[]> {
    const messages: SlackMessage[] = [];

    try {
      // Try to get thread replies first
      let hasMore = true;
      let cursor: string | undefined;

      while (hasMore) {
        const response: any = await this.client.conversations.replies({
          channel: channelId,
          ts: threadTs,
          limit: 100,
          cursor,
        });

        // Handle case where response is undefined or doesn't have ok property
        if (!response || !response.ok) {
          break;
        }

        if (response.messages && Array.isArray(response.messages)) {
          messages.push(...(response.messages as SlackMessage[]));
        }

        hasMore = response.has_more || false;
        cursor = response.response_metadata?.next_cursor;

        if (!cursor) {
          hasMore = false;
        }
      }

      // If no thread replies found, try channel history
      if (messages.length === 0) {
        const response: any = await this.client.conversations.history({
          channel: channelId,
          latest: threadTs,
          oldest: threadTs,
          inclusive: true,
          limit: 1,
        });

        if (response && response.ok && response.messages && Array.isArray(response.messages)) {
          messages.push(...(response.messages as SlackMessage[]));
        }
      }

      return messages;
    } catch (error) {
      return messages;
    }
  }

  private async getUsersInfo(userIds: string[]): Promise<Map<string, any>> {
    const users = new Map<string, any>();

    for (const userId of userIds) {
      try {
        const response = await this.client.users.info({
          user: userId,
        });

        if (response.ok && response.user) {
          users.set(userId, response.user);
        }
      } catch (error) {
        // Continue even if we can't get user info
      }
    }

    return users;
  }

  private buildContent(
    channel: SlackChannel,
    messages: SlackMessage[],
    users: Map<string, any>,
    threadTs: string
  ): any {
    const parentMessage = messages.find(m => m.ts === threadTs) || messages[0];
    const replies = messages.filter(m => m.ts !== threadTs);

    return {
      channel: {
        id: channel.id,
        name: channel.name,
        topic: channel.topic?.value || '',
        purpose: channel.purpose?.value || '',
        is_private: channel.is_private,
        is_archived: channel.is_archived,
      },
      thread_info: {
        thread_ts: threadTs,
        total_messages: messages.length,
        reply_count: replies.length,
        is_thread: replies.length > 0 || (parentMessage?.reply_count || 0) > 0,
      },
      parent_message: parentMessage ? this.formatMessage(parentMessage, users) : null,
      messages: messages.map(m => this.formatMessage(m, users)),
      participants: Array.from(users.entries()).map(([id, user]) => ({
        id,
        name: user.name || id,
        real_name: user.real_name || user.profile?.real_name || id,
        is_bot: user.is_bot || false,
      })),
    };
  }

  private formatMessage(message: SlackMessage, users: Map<string, any>): any {
    const user = message.user ? users.get(message.user) : null;

    return {
      type: message.type,
      user: message.user,
      username: user?.name || message.user || 'unknown',
      real_name: user?.real_name || user?.profile?.real_name || message.user,
      text: message.text,
      ts: message.ts,
      thread_ts: message.thread_ts,
      timestamp: this.formatTimestamp(message.ts),
      reactions: message.reactions || [],
      attachments: message.attachments || [],
      has_blocks: !!message.blocks && message.blocks.length > 0,
    };
  }

  private formatTimestamp(ts: string): string {
    const timestamp = parseFloat(ts);
    if (isNaN(timestamp)) return ts;

    const date = new Date(timestamp * 1000);
    return date.toISOString();
  }

  protected extractIdFromUrl(url: string): string | null {
    const parsed = this.parseSlackUrl(url);
    if (!parsed) return null;
    return `${parsed.channelId}-${parsed.threadTs}`;
  }
}
