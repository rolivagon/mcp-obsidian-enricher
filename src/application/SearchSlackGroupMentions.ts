/**
 * SearchSlackGroupMentions - Busca menciones de grupos de Slack donde participa el usuario
 * Extiende BaseSlackSearch para reutilizar funcionalidad común
 */

import { BaseSlackSearch, SearchMatch } from './BaseSlackSearch.js';

export interface SearchSlackGroupMentionsInput {
  userId?: string;
  timeRange?: '24h' | '48h' | '7d' | '30d';
  limit?: number;
}

export interface SearchSlackGroupMentionsResult {
  user_id: string;
  time_range: string;
  search_timestamp: string;
  groups_detected: Array<{ id: string; name: string }>;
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

interface SlackUserGroup {
  id: string;
  name: string;
  users?: string[];
}

export class SearchSlackGroupMentions extends BaseSlackSearch {
  async execute(input: SearchSlackGroupMentionsInput): Promise<SearchSlackGroupMentionsResult> {
    await this.validateToken();

    const userId = input.userId || await this.getAuthUserId();
    const timeRange = input.timeRange || '48h';
    const limit = input.limit || 50;

    // Get user groups where user belongs
    const userGroups = await this.getUserGroups(userId);

    if (userGroups.length === 0) {
      return {
        user_id: userId,
        time_range: timeRange,
        search_timestamp: new Date().toISOString(),
        groups_detected: [],
        total: 0,
        matches: [],
      };
    }

    // Build query with group IDs
    const query = this.buildGroupSearchQuery(userGroups, timeRange);

    // Execute search
    const searchResult = await this.executePaginatedSearch(query, limit);

    // Format results
    const formattedMatches = searchResult.matches.map((match: SearchMatch) => 
      this.formatSearchMatch(match, 'groups')
    );

    return {
      user_id: userId,
      time_range: timeRange,
      search_timestamp: new Date().toISOString(),
      groups_detected: userGroups.map(g => ({ id: g.id, name: g.name })),
      total: searchResult.total,
      matches: formattedMatches,
    };
  }

  private async getUserGroups(userId: string): Promise<SlackUserGroup[]> {
    const response: any = await this.client.usergroups.list({
      include_users: true,
    });

    if (!response.ok) {
      throw new Error(response.error || 'Failed to list user groups');
    }

    const groups = (response.usergroups || []) as SlackUserGroup[];
    
    // Filter groups where user is a member
    return groups.filter(group => 
      group.users && Array.isArray(group.users) && group.users.includes(userId)
    );
  }

  private buildGroupSearchQuery(
    groups: SlackUserGroup[],
    timeRange: string
  ): string {
    const parts: string[] = [];

    // Combine group IDs with OR
    const groupQueries = groups.map(g => `<!subteam^${g.id}>`);
    parts.push(groupQueries.join(' OR '));

    // Add time range
    const afterDate = this.calculateAfterDate(timeRange);
    if (afterDate) {
      parts.push(`after:${afterDate}`);
    }

    // Exclude DMs
    parts.push('-is:dm');
    parts.push('-is:mpim');

    return parts.join(' ');
  }
}
