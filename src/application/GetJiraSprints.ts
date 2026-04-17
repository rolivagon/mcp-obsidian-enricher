/**
 * GetJiraSprints - Caso de uso para obtener sprints de un board Jira
 */

import { IJiraClient, JiraSprint, SprintState } from '../infrastructure/jira/index.js';
import { CacheManager } from '../infrastructure/cache/CacheManager.js';

export interface GetJiraSprintsInput {
  boardId: number;
  state?: SprintState;
  limit?: number;
  offset?: number;
}

export interface GetJiraSprintsOutput {
  sprints: JiraSprint[];
  total: number;
  pagination: {
    limit: number;
    offset: number;
    hasMore: boolean;
  };
}

export class GetJiraSprints {
  constructor(
    private jiraClient: IJiraClient,
    private cache: CacheManager
  ) {}

  async execute(input: GetJiraSprintsInput): Promise<GetJiraSprintsOutput> {
    const { boardId, state = 'active', limit = 50, offset = 0 } = input;

    // Generar key de caché
    const cacheKey = CacheManager.generateKey('sprints', `${boardId}:${state}`);

    // Intentar obtener del caché
    const cached = this.cache.get<JiraSprint[]>(cacheKey);
    if (cached) {
      return this.paginateResults(cached, limit, offset);
    }

    // Si no está en caché, obtener de Jira
    const sprints = await this.jiraClient.getBoardSprints(boardId, state);

    // Guardar en caché
    this.cache.set(cacheKey, sprints, CacheManager.TTL.SPRINTS);

    return this.paginateResults(sprints, limit, offset);
  }

  private paginateResults(
    sprints: JiraSprint[],
    limit: number,
    offset: number
  ): GetJiraSprintsOutput {
    const total = sprints.length;
    const paginatedSprints = sprints.slice(offset, offset + limit);
    const hasMore = offset + limit < total;

    return {
      sprints: paginatedSprints,
      total,
      pagination: {
        limit,
        offset,
        hasMore,
      },
    };
  }
}
