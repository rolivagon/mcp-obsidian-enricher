/**
 * JiraApiClient - Cliente HTTP para APIs de Jira
 * Soporta Jira Software (Agile) API y Jira Core API
 */

import axios, { AxiosInstance, AxiosError } from 'axios';
import { IJiraClient } from './IJiraClient.js';
import {
  JiraSprint,
  JiraSprintsResponse,
  JiraIssue,
  JiraSprintIssuesResponse,
  JiraCommentsResponse,
  SprintState,
  JiraApiError,
  JiraBoard,
  JiraBoardsResponse,
} from './types.js';

export class JiraApiErrorException extends Error {
  constructor(
    message: string,
    public statusCode?: number,
    public isRetryable: boolean = false
  ) {
    super(message);
    this.name = 'JiraApiErrorException';
  }
}

export class JiraApiClient implements IJiraClient {
  private client: AxiosInstance;
  private readonly domain: string;

  constructor(domain: string, email: string, token: string) {
    this.domain = domain;

    // Configurar axios con auth Basic
    this.client = axios.create({
      baseURL: `https://${domain}`,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Basic ${Buffer.from(`${email}:${token}`).toString('base64')}`,
      },
      timeout: 30000, // 30 segundos timeout
    });

    // Interceptor para logging y manejo de errores
    this.client.interceptors.response.use(
      response => response,
      (error: AxiosError<JiraApiError>) => {
        return Promise.reject(this.handleError(error));
      }
    );
  }

  /**
   * Obtiene la lista de sprints de un board
   */
  async getBoardSprints(boardId: number, state: SprintState = 'active'): Promise<JiraSprint[]> {
    try {
      const params: Record<string, string | number> = {};
      if (state !== 'all') {
        params.state = state;
      }

      const response = await this.client.get<JiraSprintsResponse>(
        `/rest/agile/1.0/board/${boardId}/sprint`,
        { params }
      );

      return response.data.values;
    } catch (error) {
      if (error instanceof JiraApiErrorException) {
        throw error;
      }
      throw new JiraApiErrorException('Error al obtener sprints del board');
    }
  }

  /**
   * Obtiene los issues de un sprint específico
   */
  async getSprintIssues(
    sprintId: number,
    startAt: number = 0,
    maxResults: number = 50
  ): Promise<JiraSprintIssuesResponse> {
    try {
      const response = await this.client.get<JiraSprintIssuesResponse>(
        `/rest/agile/1.0/sprint/${sprintId}/issue`,
        {
          params: {
            startAt,
            maxResults,
          },
        }
      );

      return response.data;
    } catch (error) {
      if (error instanceof JiraApiErrorException) {
        throw error;
      }
      throw new JiraApiErrorException('Error al obtener issues del sprint');
    }
  }

  /**
   * Obtiene los detalles de un issue específico
   */
  async getIssue(issueKey: string): Promise<JiraIssue> {
    try {
      const response = await this.client.get<JiraIssue>(`/rest/api/2/issue/${issueKey}`, {
        params: {
          expand: 'renderedFields,changelog',
        },
      });

      return response.data;
    } catch (error) {
      if (error instanceof JiraApiErrorException) {
        throw error;
      }
      throw new JiraApiErrorException(`Error al obtener issue ${issueKey}`);
    }
  }

  /**
   * Obtiene los comentarios de un issue
   */
  async getIssueComments(issueKey: string): Promise<JiraCommentsResponse> {
    try {
      const response = await this.client.get<JiraCommentsResponse>(
        `/rest/api/2/issue/${issueKey}/comment`
      );

      return response.data;
    } catch (error) {
      if (error instanceof JiraApiErrorException) {
        throw error;
      }
      throw new JiraApiErrorException(`Error al obtener comentarios del issue ${issueKey}`);
    }
  }

  /**
   * Obtiene los boards de un proyecto específico
   */
  async getBoardsForProject(projectKeyOrId: string): Promise<JiraBoard[]> {
    try {
      const response = await this.client.get<JiraBoardsResponse>('/rest/agile/1.0/board', {
        params: {
          projectKeyOrId,
        },
      });

      return response.data.values;
    } catch (error) {
      if (error instanceof JiraApiErrorException) {
        throw error;
      }
      throw new JiraApiErrorException(`Error al obtener boards del proyecto ${projectKeyOrId}`);
    }
  }

  /**
   * Maneja errores de la API y genera mensajes amigables
   */
  private handleError(error: AxiosError<JiraApiError>): JiraApiErrorException {
    const statusCode = error.response?.status;
    const errorData = error.response?.data;

    // Mensajes específicos por código HTTP
    switch (statusCode) {
      case 401:
        return new JiraApiErrorException(
          'Error de autenticación con Jira. Verifica JIRA_TOKEN y JIRA_EMAIL.',
          statusCode,
          false
        );

      case 403:
        return new JiraApiErrorException(
          'No tienes permisos para acceder a este recurso en Jira.',
          statusCode,
          false
        );

      case 404:
        return new JiraApiErrorException('Recurso no encontrado en Jira.', statusCode, false);

      case 429:
        return new JiraApiErrorException(
          'Límite de peticiones alcanzado, intenta en 60 segundos',
          statusCode,
          true
        );

      case 503:
      case 502:
      case 504:
        return new JiraApiErrorException(
          'Jira no disponible, intenta en 5 minutos',
          statusCode,
          true
        );

      default: {
        // Intentar extraer mensaje de error de Jira
        const errorMessage =
          errorData?.errorMessages?.[0] ||
          Object.values(errorData?.errors || {})[0] ||
          error.message ||
          'Error desconocido al conectar con Jira';

        return new JiraApiErrorException(
          errorMessage,
          statusCode,
          statusCode ? statusCode >= 500 : false
        );
      }
    }
  }

  /**
   * Verifica la conectividad con Jira
   */
  async healthCheck(): Promise<boolean> {
    try {
      await this.client.get('/rest/api/2/myself');
      return true;
    } catch {
      return false;
    }
  }
}
