/**
 * SearchSlackDmMessages - Busca mensajes en DMs del usuario
 * Usa conversations.list para obtener DMs + conversations.history para mensajes
 * Extiende BaseSlackSearch para reutilizar funcionalidad común
 */

import { BaseSlackSearch } from './BaseSlackSearch.js';

export interface SearchSlackDmMessagesInput {
  userId?: string;
  timeRange?: '24h' | '48h' | '7d' | '30d';
  limit?: number;
  includeMpim?: boolean;
  skipErrors?: boolean;
}

export interface SearchSlackDmMessagesResult {
  user_id: string;
  time_range: string;
  search_timestamp: string;
  total: number;
  dm_count: number;
  matches: Array<{
    ts: string;
    text: string;
    dm_id: string;
    user: { id: string; name: string };
    is_from_me: boolean;
    timestamp_formatted: string;
  }>;
}

interface SlackConversation {
  id: string;
  is_im?: boolean;
  is_mpim?: boolean;
  user?: string;
}

interface SlackMessage {
  ts: string;
  text: string;
  user: string;
}

export class SearchSlackDmMessages extends BaseSlackSearch {
  async execute(input: SearchSlackDmMessagesInput): Promise<SearchSlackDmMessagesResult> {
    await this.validateToken();

    const userId = input.userId || (await this.getAuthUserId());
    const timeRange = input.timeRange || '48h';
    const limit = input.limit || 50;
    const skipErrors = input.skipErrors || false;

    // Get all DMs
    const dms = await this.getUserDms(input.includeMpim || false);

    // Get messages from each DM
    const allMessages: Array<{
      ts: string;
      text: string;
      dm_id: string;
      user: { id: string; name: string };
      is_from_me: boolean;
      timestamp_formatted: string;
    }> = [];

    const oldest = this.calculateOldestTimestamp(timeRange);

    for (const dm of dms) {
      try {
        const messages = await this.getDmHistory(dm.id, oldest, limit);

        // Get user info for this DM
        const userInfo = await this.getUserInfo(dm.user);

        const formattedMessages = messages.map((msg: SlackMessage) => ({
          ts: msg.ts,
          text: msg.text,
          dm_id: dm.id,
          user: {
            id: msg.user,
            name: userInfo?.name || msg.user,
          },
          is_from_me: msg.user === userId,
          timestamp_formatted: this.formatTimestamp(msg.ts),
        }));

        allMessages.push(...formattedMessages);
      } catch (error) {
        if (!skipErrors) {
          throw error;
        }
        // Skip this DM and continue
      }
    }

    // Sort by timestamp descending
    allMessages.sort((a, b) => parseFloat(b.ts) - parseFloat(a.ts));

    return {
      user_id: userId,
      time_range: timeRange,
      search_timestamp: new Date().toISOString(),
      total: allMessages.length,
      dm_count: dms.length,
      matches: allMessages,
    };
  }

  private async getUserDms(includeMpim: boolean): Promise<SlackConversation[]> {
    const types = includeMpim ? 'im,mpim' : 'im';

    const response: any = await this.client.conversations.list({
      types,
      limit: 1000,
    });

    if (!response.ok) {
      throw new Error(response.error || 'Failed to list conversations');
    }

    return (response.channels || []).filter(
      (c: SlackConversation) => c.is_im || (includeMpim && c.is_mpim)
    );
  }

  private async getDmHistory(
    dmId: string,
    oldest: string | undefined,
    limit: number
  ): Promise<SlackMessage[]> {
    const response: any = await this.client.conversations.history({
      channel: dmId,
      oldest,
      limit,
    });

    if (!response.ok) {
      throw new Error(response.error || 'Failed to get conversation history');
    }

    return response.messages || [];
  }

  private async getUserInfo(userId: string | undefined): Promise<{ name: string } | null> {
    if (!userId) return null;

    try {
      const response: any = await this.client.users.info({ user: userId });
      if (response.ok && response.user) {
        return {
          name: response.user.name || response.user.real_name || userId,
        };
      }
    } catch (error) {
      // Return null if user info fails
    }
    return null;
  }

  private calculateOldestTimestamp(timeRange: string): string | undefined {
    const now = Date.now() / 1000;
    let seconds: number;

    switch (timeRange) {
      case '24h':
        seconds = 24 * 60 * 60;
        break;
      case '48h':
        seconds = 48 * 60 * 60;
        break;
      case '7d':
        seconds = 7 * 24 * 60 * 60;
        break;
      case '30d':
        seconds = 30 * 24 * 60 * 60;
        break;
      default:
        return undefined;
    }

    return (now - seconds).toFixed(6);
  }
}
