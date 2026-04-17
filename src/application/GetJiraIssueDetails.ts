/**
 * GetJiraIssueDetails - Caso de uso para obtener detalles completos de un issue
 */

import { IJiraClient, JiraIssue, JiraComment, IssueLink } from '../infrastructure/jira/index.js';
import { CacheManager } from '../infrastructure/cache/CacheManager.js';

export interface GetJiraIssueDetailsInput {
  issueKey: string;
  includeComments?: boolean;
  includeLinkedIssues?: boolean;
}

export interface LinkedIssue {
  linkType: string;
  direction: 'inward' | 'outward';
  issue: {
    key: string;
    summary: string;
    status: {
      name: string;
      category?: string;
    };
  };
}

export interface GetJiraIssueDetailsOutput {
  issue: {
    key: string;
    id: string;
    summary: string;
    description?: unknown; // ADF
    status: {
      name: string;
      category: string;
    };
    assignee?: {
      displayName: string;
      email?: string;
    };
    reporter?: {
      displayName: string;
      email?: string;
    };
    priority?: string;
    labels: string[];
    components: string[];
    fixVersions: string[];
    storyPoints?: number;
    created: string;
    updated: string;
    customFields: Record<string, unknown>;
  };
  comments?: {
    total: number;
    items: Array<{
      id: string;
      author: string;
      body: unknown; // ADF
      created: string;
    }>;
  };
  linkedIssues?: {
    total: number;
    items: LinkedIssue[];
    moreAvailable: boolean;
    message?: string;
  };
}

export class GetJiraIssueDetails {
  private readonly MAX_LINKED_ISSUES = 10;

  constructor(
    private jiraClient: IJiraClient,
    private cache: CacheManager
  ) {}

  async execute(input: GetJiraIssueDetailsInput): Promise<GetJiraIssueDetailsOutput> {
    const { issueKey, includeComments = true, includeLinkedIssues = true } = input;

    // Obtener issue (con caché)
    const issue = await this.getIssueWithCache(issueKey);

    // Obtener comentarios si se solicita
    let comments: GetJiraIssueDetailsOutput['comments'] | undefined;
    if (includeComments) {
      comments = await this.getCommentsWithCache(issueKey);
    }

    // Procesar linked issues si se solicita
    let linkedIssues: GetJiraIssueDetailsOutput['linkedIssues'] | undefined;
    if (includeLinkedIssues && issue.fields.issuelinks) {
      linkedIssues = this.processLinkedIssues(issue.fields.issuelinks);
    }

    return {
      issue: this.mapIssueToOutput(issue),
      comments,
      linkedIssues,
    };
  }

  private async getIssueWithCache(issueKey: string): Promise<JiraIssue> {
    const cacheKey = CacheManager.generateKey('issue', issueKey);

    const cached = this.cache.get<JiraIssue>(cacheKey);
    if (cached) {
      return cached;
    }

    const issue = await this.jiraClient.getIssue(issueKey);
    this.cache.set(cacheKey, issue, CacheManager.TTL.ISSUES);

    return issue;
  }

  private async getCommentsWithCache(
    issueKey: string
  ): Promise<GetJiraIssueDetailsOutput['comments']> {
    const cacheKey = CacheManager.generateKey('comments', issueKey);

    const cached = this.cache.get<JiraComment[]>(cacheKey);
    let comments: JiraComment[];

    if (cached) {
      comments = cached;
    } else {
      const response = await this.jiraClient.getIssueComments(issueKey);
      comments = response.comments;
      this.cache.set(cacheKey, comments, CacheManager.TTL.COMMENTS);
    }

    return {
      total: comments.length,
      items: comments.map(comment => ({
        id: comment.id,
        author: comment.author.displayName,
        body: comment.body,
        created: comment.created,
      })),
    };
  }

  private processLinkedIssues(issueLinks: IssueLink[]): GetJiraIssueDetailsOutput['linkedIssues'] {
    const linked: LinkedIssue[] = [];

    for (const link of issueLinks.slice(0, this.MAX_LINKED_ISSUES)) {
      if (link.inwardIssue) {
        linked.push({
          linkType: link.type.inward,
          direction: 'inward',
          issue: {
            key: link.inwardIssue.key,
            summary: link.inwardIssue.fields.summary,
            status: {
              name: link.inwardIssue.fields.status.name,
            },
          },
        });
      }

      if (link.outwardIssue) {
        linked.push({
          linkType: link.type.outward,
          direction: 'outward',
          issue: {
            key: link.outwardIssue.key,
            summary: link.outwardIssue.fields.summary,
            status: {
              name: link.outwardIssue.fields.status.name,
            },
          },
        });
      }
    }

    const total = issueLinks.length;
    const moreAvailable = total > this.MAX_LINKED_ISSUES;

    return {
      total,
      items: linked,
      moreAvailable,
      message: moreAvailable ? `Y ${total - this.MAX_LINKED_ISSUES} más...` : undefined,
    };
  }

  private mapIssueToOutput(issue: JiraIssue): GetJiraIssueDetailsOutput['issue'] {
    const fields = issue.fields;

    // Extraer campos custom (todos excepto los conocidos)
    const knownFields = [
      'summary',
      'description',
      'status',
      'assignee',
      'reporter',
      'priority',
      'labels',
      'components',
      'fixVersions',
      'issuelinks',
      'created',
      'updated',
      'creator',
    ];

    const customFields: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(fields)) {
      if (!knownFields.includes(key) && !key.startsWith('customfield_')) {
        customFields[key] = value;
      }
    }

    return {
      key: issue.key,
      id: issue.id,
      summary: fields.summary,
      description: fields.description,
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
      reporter: fields.reporter
        ? {
            displayName: fields.reporter.displayName,
            email: fields.reporter.emailAddress,
          }
        : undefined,
      priority: fields.priority?.name,
      labels: fields.labels || [],
      components: (fields.components || []).map((c: { name: string }) => c.name),
      fixVersions: (fields.fixVersions || []).map((v: { name: string }) => v.name),
      storyPoints:
        typeof fields.customfield_10016 === 'number' ? fields.customfield_10016 : undefined,
      created: fields.created || '',
      updated: fields.updated || '',
      customFields,
    };
  }
}
