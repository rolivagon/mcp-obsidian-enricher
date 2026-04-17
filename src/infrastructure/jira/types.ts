/**
 * Tipos para respuestas de la API de Jira
 */

/**
 * Representa un Sprint en Jira
 */
export interface JiraSprint {
  id: number;
  self: string;
  state: 'active' | 'future' | 'closed';
  name: string;
  goal?: string;
  startDate?: string;
  endDate?: string;
  completeDate?: string;
  originBoardId?: number;
}

/**
 * Respuesta de la API al listar sprints
 */
export interface JiraSprintsResponse {
  values: JiraSprint[];
  maxResults: number;
  startAt: number;
  total: number;
  isLast: boolean;
}

/**
 * Representa un Issue en Jira
 */
export interface JiraIssue {
  id: string;
  self: string;
  key: string;
  fields: {
    summary: string;
    description?: unknown; // ADF (Atlassian Document Format)
    status: {
      name: string;
      statusCategory: {
        name: string;
        key: string;
      };
    };
    assignee?: {
      displayName: string;
      emailAddress?: string;
      accountId: string;
    };
    creator?: {
      displayName: string;
      emailAddress?: string;
      accountId: string;
    };
    reporter?: {
      displayName: string;
      emailAddress?: string;
      accountId: string;
    };
    priority?: {
      name: string;
      id: string;
    };
    labels?: string[];
    components?: Array<{
      name: string;
      id: string;
    }>;
    fixVersions?: Array<{
      name: string;
      id: string;
    }>;
    issuelinks?: IssueLink[];
    created?: string;
    updated?: string;
    [key: string]: unknown; // Custom fields
  };
}

/**
 * Representa un link entre issues
 */
export interface IssueLink {
  id: string;
  self: string;
  type: {
    name: string;
    inward: string;
    outward: string;
  };
  inwardIssue?: {
    id: string;
    key: string;
    self: string;
    fields: {
      summary: string;
      status: {
        name: string;
      };
    };
  };
  outwardIssue?: {
    id: string;
    key: string;
    self: string;
    fields: {
      summary: string;
      status: {
        name: string;
      };
    };
  };
}

/**
 * Representa un comentario en un issue
 */
export interface JiraComment {
  id: string;
  self: string;
  author: {
    displayName: string;
    emailAddress?: string;
    accountId: string;
  };
  body: unknown; // ADF
  created: string;
  updated: string;
  visibility?: {
    type: string;
    value: string;
  };
}

/**
 * Respuesta de la API al obtener comentarios
 */
export interface JiraCommentsResponse {
  comments: JiraComment[];
  maxResults: number;
  total: number;
  startAt: number;
}

/**
 * Respuesta de la API al listar issues de un sprint
 */
export interface JiraSprintIssuesResponse {
  issues: JiraIssue[];
  maxResults: number;
  startAt: number;
  total: number;
}

/**
 * Estados de sprint permitidos
 */
export type SprintState = 'active' | 'future' | 'closed' | 'all';

/**
 * Representa un Board en Jira
 */
export interface JiraBoard {
  id: number;
  self: string;
  name: string;
  type: 'scrum' | 'kanban' | string;
  location?: {
    projectId: number;
    projectName: string;
    projectKey: string;
  };
}

/**
 * Respuesta de la API al listar boards
 */
export interface JiraBoardsResponse {
  values: JiraBoard[];
  maxResults: number;
  startAt: number;
  total: number;
  isLast: boolean;
}

/**
 * Error de la API de Jira
 */
export interface JiraApiError {
  errorMessages?: string[];
  errors?: Record<string, string>;
}
