/**
 * SearchSlackUserMentions - Busca menciones directas @usuario en Slack
 * Extiende BaseSlackSearch para reutilizar funcionalidad común
 */

import { BaseSlackSearch, SearchMatch } from './BaseSlackSearch.js';

export interface SearchSlackUserMentionsInput {
  userId?: string;
  timeRange?: '24h' | '48h' | '7d' | '30d';
  channels?: string[];
  limit?: number;
}

export interface SearchSlackUserMentionsResult {
  user_id: string;
  time_range: string;
  search_timestamp: string;
  total: number;
  matches: Array<{
    ts: string;
    channel: { id: string; name: string };
    user: { id: string; name: string };
    text: string;
    permalink: string;
    timestamp_formatted: string;
  }>;
}

export class SearchSlackUserMentions extends BaseSlackSearch {
  async execute(input: SearchSlackUserMentionsInput): Promise<SearchSlackUserMentionsResult> {
    await this.validateToken();

    // Get user ID (from input or authenticated user)
    const userId = input.userId || (await this.getAuthUserId());
    const timeRange = input.timeRange || '48h';
    const limit = input.limit || 50;

    // Build search query
    const query = this.buildSearchQuery(userId, timeRange, input.channels);

    // Execute search
    const searchResult = await this.executePaginatedSearch(query, limit);

    // Format results
    const formattedMatches = searchResult.matches.map((match: SearchMatch) =>
      this.formatSearchMatch(match, 'direct')
    );

    return {
      user_id: userId,
      time_range: timeRange,
      search_timestamp: new Date().toISOString(),
      total: searchResult.total,
      matches: formattedMatches,
    };
  }

  private buildSearchQuery(userId: string, timeRange: string, channels?: string[]): string {
    const parts: string[] = [];

    // Add user mention
    parts.push(`<@${userId}>`);

    // Add time range filter
    const afterDate = this.calculateAfterDate(timeRange);
    if (afterDate) {
      parts.push(`after:${afterDate}`);
    }

    // Exclude DMs - solo menciones en canales públicos/privados
    parts.push('-is:dm');
    parts.push('-is:mpim');

    // Add channel filters if specified
    if (channels && channels.length > 0) {
      channels.forEach(channel => {
        parts.push(`in:${channel}`);
      });
    }

    return parts.join(' ');
  }
}
