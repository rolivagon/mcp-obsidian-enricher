import { WebClient } from '@slack/web-api';

export interface ListSlackChannelsInput {
  excludeArchived?: boolean;
  limit?: number;
  types?: string;
}

export interface ListSlackChannelsResult {
  channels: any[];
  pagination: {
    total: number;
    cursor?: string;
  };
  total: number;
}

interface SlackChannel {
  id: string;
  name: string;
  name_normalized?: string;
  is_channel: boolean;
  is_group: boolean;
  is_im: boolean;
  is_mpim: boolean;
  is_private: boolean;
  is_archived: boolean;
  created: number;
  creator: string;
  num_members?: number;
  topic?: {
    value: string;
    creator: string;
    last_set: number;
  };
  purpose?: {
    value: string;
    creator: string;
    last_set: number;
  };
  unread_count?: number;
  latest?: {
    type: string;
    user: string;
    text: string;
    ts: string;
  };
}

export class ListSlackChannels {
  private client: WebClient;
  private token: string;

  constructor(token: string) {
    this.token = token;
    this.client = new WebClient(token);
  }

  async execute(input: ListSlackChannelsInput): Promise<ListSlackChannelsResult> {
    if (!this.token) {
      throw new Error('Slack token is required');
    }

    const channels: any[] = [];
    let cursor: string | undefined;
    let hasMore = true;
    let totalCount = 0;

    // Types of channels to fetch
    const types = input.types || ['public_channel', 'private_channel', 'im', 'mpim'].join(',');

    // Build exclude_archived parameter
    const excludeArchived = input.excludeArchived ? true : undefined;

    try {
      while (hasMore) {
        const response: any = await this.client.users.conversations({
          types,
          cursor,
          limit: 200,
          exclude_archived: excludeArchived,
        });

        if (!response.ok) {
          throw new Error(response.error || 'Failed to list channels');
        }

        let fetchedChannels = (response.channels || []) as SlackChannel[];

        // Filter archived channels if excludeArchived is true
        if (input.excludeArchived) {
          fetchedChannels = fetchedChannels.filter(c => !c.is_archived);
        }

        // Process and format each channel
        for (const channel of fetchedChannels) {
          channels.push(this.formatChannel(channel));
        }

        // Check for pagination
        hasMore = response.response_metadata?.next_cursor ? true : false;
        cursor = response.response_metadata?.next_cursor;

        // Limit check
        if (input.limit && channels.length >= input.limit) {
          channels.splice(input.limit);
          break;
        }

        // Safety check - prevent infinite loops
        if (!cursor || cursor === '') {
          hasMore = false;
        }
      }

      return {
        channels,
        pagination: {
          total: channels.length,
          cursor,
        },
        total: channels.length,
      };
    } catch (error) {
      if (error instanceof Error) {
        throw error;
      }
      throw new Error('Failed to list channels');
    }
  }

  private formatChannel(channel: SlackChannel): any {
    const channelType = this.getChannelType(channel);

    return {
      id: channel.id,
      name: channel.name || channel.id,
      name_normalized: channel.name_normalized || channel.name || channel.id,
      type: channelType,
      is_private: channel.is_private,
      is_archived: channel.is_archived,
      created_at: channel.created,
      creator: channel.creator,
      member_count: channel.num_members || 0,
      topic: channel.topic?.value || '',
      purpose: channel.purpose?.value || '',
      unread_count: channel.unread_count || 0,
      last_activity: channel.latest
        ? {
            timestamp: this.formatTimestamp(channel.latest.ts),
            preview: channel.latest.text?.substring(0, 100) || '',
            user: channel.latest.user,
          }
        : null,
    };
  }

  private getChannelType(channel: SlackChannel): string {
    if (channel.is_im) return 'im';
    if (channel.is_mpim) return 'mpim';
    if (channel.is_group) return 'group';
    if (channel.is_channel) return 'channel';
    return 'unknown';
  }

  private formatTimestamp(ts: string): string {
    const timestamp = parseFloat(ts);
    if (isNaN(timestamp)) return ts;

    const date = new Date(timestamp * 1000);
    return date.toISOString();
  }
}
