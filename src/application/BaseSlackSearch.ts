/**
 * BaseSlackSearch - Clase base para búsquedas en Slack
 * Proporciona funcionalidad común reutilizable
 */

import { WebClient } from '@slack/web-api';

export interface SearchMatch {
  type: string;
  user: string;
  username?: string;
  ts: string;
  text: string;
  permalink: string;
  channel: {
    id: string;
    name: string;
  };
  previous?: any;
  previous_2?: any;
  next?: any;
  next_2?: any;
}

export interface FormattedMatch {
  ts: string;
  channel: { id: string; name: string };
  user: { id: string; name: string };
  text: string;
  permalink: string;
  type: string;
  timestamp_formatted: string;
}

export interface PaginatedSearchResult {
  matches: SearchMatch[];
  total: number;
}

export class BaseSlackSearch {
  protected client: WebClient;
  protected token: string;

  constructor(token: string) {
    if (!token) {
      throw new Error('Slack token is required. Please set SLACK_TOKEN environment variable.');
    }
    this.token = token;
    this.client = new WebClient(token);
  }

  /**
   * Valida que exista un token configurado
   */
  protected async validateToken(): Promise<void> {
    if (!this.token) {
      throw new Error(
        'Slack token is required. Please configure authentication:\n' +
          '1. Run: npm run setup\n' +
          '2. Or set SLACK_TOKEN environment variable'
      );
    }
  }

  /**
   * Obtiene el user_id del usuario autenticado
   */
  protected async getAuthUserId(): Promise<string> {
    const response = await this.client.auth.test();
    if (!response.user_id) {
      throw new Error('Unable to get authenticated user info');
    }
    return response.user_id;
  }

  /**
   * Ejecuta búsqueda paginada de mensajes
   */
  protected async executePaginatedSearch(
    query: string,
    maxResults: number
  ): Promise<PaginatedSearchResult> {
    const results: SearchMatch[] = [];
    let totalCount = 0;
    let page = 1;
    const count = 20; // Slack's max per page

    while (results.length < maxResults) {
      const response: any = await this.client.search.messages({
        query,
        page,
        count,
      });

      if (!response.ok) {
        throw new Error(response.error || 'Search failed');
      }

      const messages = response.messages || {};
      totalCount = messages.total || totalCount;
      const matches = messages.matches || [];

      results.push(...matches);

      const pageCount =
        messages.paging?.pages ||
        messages.paging?.page_count ||
        messages.pagination?.pages ||
        messages.pagination?.page_count;
      if (!pageCount || page >= pageCount || matches.length === 0) {
        break;
      }

      page++;
    }

    return {
      matches: results.slice(0, maxResults),
      total: totalCount,
    };
  }

  /**
   * Calcula fecha "after" para filtros de tiempo
   */
  protected calculateAfterDate(timeRange: string): string | null {
    const now = new Date();
    let afterDate: Date;

    switch (timeRange) {
      case '24h':
        afterDate = new Date(now.getTime() - 24 * 60 * 60 * 1000);
        break;
      case '48h':
        afterDate = new Date(now.getTime() - 48 * 60 * 60 * 1000);
        break;
      case '7d':
        afterDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case '30d':
        afterDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        break;
      default:
        return null;
    }

    return afterDate.toISOString().split('T')[0];
  }

  /**
   * Formatea timestamp de Slack a ISO string
   */
  protected formatTimestamp(ts: string): string {
    const timestamp = parseFloat(ts);
    if (isNaN(timestamp)) return ts;

    const date = new Date(timestamp * 1000);
    return date.toISOString();
  }

  /**
   * Formatea un match de búsqueda al formato estándar
   */
  protected formatSearchMatch(match: SearchMatch, type: string): FormattedMatch {
    return {
      ts: match.ts,
      channel: match.channel,
      user: {
        id: match.user,
        name: match.username || match.user,
      },
      text: match.text,
      permalink: match.permalink,
      type,
      timestamp_formatted: this.formatTimestamp(match.ts),
    };
  }
}
