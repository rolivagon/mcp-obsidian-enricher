/**
 * GetJiraSprintIssues - Caso de uso para obtener issues de un sprint
 */

import { IJiraClient, JiraIssue } from '../infrastructure/jira/index.js';
import { CacheManager } from '../infrastructure/cache/CacheManager.js';

export interface GetJiraSprintIssuesInput {
  sprintId: number;
  limit?: number;
  offset?: number;
}

export interface SprintIssue {
  id: string;
  key: string;
  summary: string;
  status: {
    name: string;
    category: string;
  };
  assignee?: {
    displayName: string;
    email?: string;
  };
  priority?: string;
  storyPoints?: number;
}

export interface GetJiraSprintIssuesOutput {
  issues: SprintIssue[];
  total: number;
  pagination: {
    limit: number;
    offset: number;
    hasMore: boolean;
  };
}

export class GetJiraSprintIssues {
  constructor(
    private jiraClient: IJiraClient,
    private cache: CacheManager
  ) {}

  async execute(input: GetJiraSprintIssuesInput): Promise<GetJiraSprintIssuesOutput> {
    const { sprintId, limit = 50, offset = 0 } = input;

    // Generar key de caché
    const cacheKey = CacheManager.generateKey('sprint-issues', `${sprintId}:${offset}:${limit}`);

    // Intentar obtener del caché
    const cached = this.cache.get<{ issues: SprintIssue[]; total: number }>(cacheKey);
    if (cached) {
      return {
        ...cached,
        pagination: {
          limit,
          offset,
          hasMore: offset + cached.issues.length < cached.total,
        },
      };
    }

    // Si no está en caché, obtener de Jira
    const response = await this.jiraClient.getSprintIssues(sprintId, offset, limit);

    // Mapear a formato simplificado
    const issues = response.issues.map((issue: JiraIssue) => this.mapIssue(issue));

    const result = {
      issues,
      total: response.total,
      pagination: {
        limit,
        offset,
        hasMore: offset + issues.length < response.total,
      },
    };

    // Guardar en caché (solo los datos esenciales)
    this.cache.set(cacheKey, { issues, total: response.total }, CacheManager.TTL.ISSUES);

    return result;
  }

  private mapIssue(issue: JiraIssue): SprintIssue {
    const fields = issue.fields;

    return {
      id: issue.id,
      key: issue.key,
      summary: fields.summary,
      status: {
        name: fields.status?.name || 'Unknown',
        category: fields.status?.statusCategory?.name || 'Unknown',
      },
      assignee: fields.assignee
        ? {
            displayName: fields.assignee.displayName,
            email: fields.assignee.emailAddress,
          }
        : undefined,
      priority: fields.priority?.name,
      storyPoints:
        typeof fields.customfield_10016 === 'number' ? fields.customfield_10016 : undefined,
    };
  }
}
