/**
 * GetJiraActiveSprint - Caso de uso para obtener el sprint activo de un proyecto específico
 * Simplifica el flujo: project key → board → sprint activo → issues
 */

import { IJiraClient, JiraBoard, JiraSprint } from '../infrastructure/jira/index.js';
import { CacheManager } from '../infrastructure/cache/CacheManager.js';

export interface GetJiraActiveSprintInput {
  projectKey: string; // ej: 'TXM' o 'T12'
}

export interface BoardInfo {
  id: number;
  name: string;
  type: string;
}

export interface GetJiraActiveSprintOutput {
  projectKey: string;
  boards: BoardInfo[];
  activeSprint?: {
    id: number;
    name: string;
    goal?: string;
    startDate?: string;
    endDate?: string;
    state: string;
    boardId: number;
    boardName: string;
  };
  issuesCount?: number;
  message?: string;
}

export class GetJiraActiveSprint {
  constructor(
    private jiraClient: IJiraClient,
    private cache: CacheManager
  ) {}

  async execute(input: GetJiraActiveSprintInput): Promise<GetJiraActiveSprintOutput> {
    const { projectKey } = input;

    // 1. Obtener boards del proyecto
    const boards = await this.getProjectBoards(projectKey);

    if (boards.length === 0) {
      return {
        projectKey,
        boards: [],
        message: `No se encontraron boards para el proyecto ${projectKey}`,
      };
    }

    // 2. Buscar sprint activo en cada board
    for (const board of boards) {
      const activeSprints = await this.jiraClient.getBoardSprints(board.id, 'active');

      if (activeSprints.length > 0) {
        const sprint = activeSprints[0]; // Tomar el primer sprint activo

        // Obtener conteo de issues
        const issuesResponse = await this.jiraClient.getSprintIssues(sprint.id, 0, 1);

        return {
          projectKey,
          boards: boards.map(b => ({ id: b.id, name: b.name, type: b.type })),
          activeSprint: {
            id: sprint.id,
            name: sprint.name,
            goal: sprint.goal,
            startDate: sprint.startDate,
            endDate: sprint.endDate,
            state: sprint.state,
            boardId: board.id,
            boardName: board.name,
          },
          issuesCount: issuesResponse.total,
        };
      }
    }

    // No hay sprints activos
    return {
      projectKey,
      boards: boards.map(b => ({ id: b.id, name: b.name, type: b.type })),
      message: `No hay sprints activos actualmente en el proyecto ${projectKey}. Los boards disponibles son: ${boards.map(b => b.name).join(', ')}`,
    };
  }

  private async getProjectBoards(projectKey: string): Promise<JiraBoard[]> {
    const cacheKey = CacheManager.generateKey('project-boards', projectKey);

    const cached = this.cache.get<JiraBoard[]>(cacheKey);
    if (cached) {
      return cached;
    }

    const boards = await this.jiraClient.getBoardsForProject(projectKey);
    this.cache.set(cacheKey, boards, CacheManager.TTL.SPRINTS);

    return boards;
  }
}
