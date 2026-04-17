/**
 * SearchSlackChannelAnnouncements - Busca anuncios @channel, @here, @everyone en canales de Slack
 * Extiende BaseSlackSearch para reutilizar funcionalidad común
 */

import { BaseSlackSearch, SearchMatch } from './BaseSlackSearch.js';

export interface SearchSlackChannelAnnouncementsInput {
  userId?: string;
  timeRange?: '24h' | '48h' | '7d' | '30d';
  channels?: string[];
  limit?: number;
}

export interface SearchSlackChannelAnnouncementsResult {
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
    type: string;
  }>;
}

export class SearchSlackChannelAnnouncements extends BaseSlackSearch {
  async execute(input: SearchSlackChannelAnnouncementsInput): Promise<SearchSlackChannelAnnouncementsResult> {
    await this.validateToken();

    const userId = input.userId || await this.getAuthUserId();
    const timeRange = input.timeRange || '48h';
    const limit = input.limit || 50;

    // Build query for announcements
    const query = this.buildAnnouncementsQuery(timeRange, input.channels);

    // Execute search
    const searchResult = await this.executePaginatedSearch(query, limit);

    // Format results
    const formattedMatches = searchResult.matches.map((match: SearchMatch) => 
      this.formatSearchMatch(match, 'announcement')
    );

    return {
      user_id: userId,
      time_range: timeRange,
      search_timestamp: new Date().toISOString(),
      total: searchResult.total,
      matches: formattedMatches,
    };
  }

  private buildAnnouncementsQuery(
    timeRange: string,
    channels?: string[]
  ): string {
    const parts: string[] = [];

    // Add channel announcements
    parts.push('<!channel> OR <!here> OR <!everyone>');

    // Add time range
    const afterDate = this.calculateAfterDate(timeRange);
    if (afterDate) {
      parts.push(`after:${afterDate}`);
    }

    // Exclude DMs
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
