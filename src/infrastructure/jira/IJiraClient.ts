/**
 * Interfaz común para clientes de Jira
 */

import {
  JiraSprint,
  JiraSprintsResponse,
  JiraIssue,
  JiraSprintIssuesResponse,
  JiraCommentsResponse,
  SprintState,
  JiraBoard,
  JiraBoardsResponse,
} from './types.js';

export interface IJiraClient {
  getBoardsForProject(projectKeyOrId: string): Promise<JiraBoard[]>;
  getBoardSprints(boardId: number, state?: SprintState): Promise<JiraSprint[]>;
  getSprintIssues(
    sprintId: number,
    startAt?: number,
    maxResults?: number
  ): Promise<JiraSprintIssuesResponse>;
  getIssue(issueKey: string): Promise<JiraIssue>;
  getIssueComments(issueKey: string): Promise<JiraCommentsResponse>;
}
