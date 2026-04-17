/**
 * JiraOAuthClient - Cliente OAuth 2.0 para APIs de Jira
 * Soporta flujo OAuth 2.0 (3LO) para organizaciones con SSO
 */

import axios, { AxiosInstance } from 'axios';
import { Issuer, BaseClient, TokenSet } from 'openid-client';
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
import { JiraApiErrorException } from './JiraApiClient.js';

interface OAuthConfig {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
  cloudId: string;
}

export class JiraOAuthClient implements IJiraClient {
  private client: BaseClient | null = null;
  private tokenSet: TokenSet | null = null;
  private axiosClient: AxiosInstance;
  private readonly config: OAuthConfig;

  constructor(config: OAuthConfig) {
    this.config = config;
    this.axiosClient = axios.create({
      timeout: 30000,
    });
  }

  /**
   * Inicializa el cliente OAuth
   */
  async initialize(): Promise<void> {
    const issuer = await Issuer.discover('https://auth.atlassian.com');

    this.client = new issuer.Client({
      client_id: this.config.clientId,
      client_secret: this.config.clientSecret,
      redirect_uris: [this.config.redirectUri],
      response_types: ['code'],
    });
  }

  /**
   * Genera la URL de autorización
   */
  getAuthorizationUrl(): string {
    if (!this.client) {
      throw new Error('Client not initialized. Call initialize() first.');
    }

    return this.client.authorizationUrl({
      scope: 'read:jira-work read:jira-user offline_access',
      audience: 'api.atlassian.com',
      prompt: 'consent',
    });
  }

  /**
   * Intercambia el código de autorización por tokens
   */
  async exchangeCode(code: string): Promise<void> {
    if (!this.client) {
      throw new Error('Client not initialized. Call initialize() first.');
    }

    const params = this.client.callbackParams(`?code=${code}`);
    this.tokenSet = await this.client.callback(this.config.redirectUri, params);
  }

  /**
   * Establece un access token existente
   */
  setAccessToken(token: string): void {
    this.tokenSet = new TokenSet({
      access_token: token,
      token_type: 'Bearer',
    });
  }

  /**
   * Obtiene el access token actual
   */
  getAccessToken(): string | undefined {
    return this.tokenSet?.access_token;
  }

  /**
   * Refresca el token si es necesario
   */
  async refreshToken(): Promise<void> {
    if (!this.client || !this.tokenSet) {
      throw new Error('No token to refresh');
    }

    if (this.tokenSet.expired()) {
      this.tokenSet = await this.client.refresh(this.tokenSet);
    }
  }

  /**
   * Realiza una petición autenticada
   */
  private async request<T>(url: string, method: string = 'GET'): Promise<T> {
    if (!this.tokenSet) {
      throw new JiraApiErrorException('No access token. Authenticate first.');
    }

    // Refrescar token si es necesario
    if (this.tokenSet.expired()) {
      await this.refreshToken();
    }

    try {
      const response = await this.axiosClient.request<T>({
        method,
        url: `https://api.atlassian.com/ex/jira/${this.config.cloudId}${url}`,
        headers: {
          Authorization: `Bearer ${this.tokenSet.access_token}`,
          Accept: 'application/json',
        },
      });

      return response.data;
    } catch (error: any) {
      throw this.handleError(error);
    }
  }

  /**
   * Obtiene los boards de un proyecto
   */
  async getBoardsForProject(projectKeyOrId: string): Promise<JiraBoard[]> {
    try {
      const response = await this.request<JiraBoardsResponse>(
        `/rest/agile/1.0/board?projectKeyOrId=${projectKeyOrId}`
      );
      return response.values;
    } catch (error) {
      if (error instanceof JiraApiErrorException) {
        throw error;
      }
      throw new JiraApiErrorException(`Error al obtener boards del proyecto ${projectKeyOrId}`);
    }
  }

  /**
   * Obtiene la lista de sprints de un board
   */
  async getBoardSprints(boardId: number, state: SprintState = 'active'): Promise<JiraSprint[]> {
    try {
      const stateParam = state !== 'all' ? `?state=${state}` : '';
      const response = await this.request<JiraSprintsResponse>(
        `/rest/agile/1.0/board/${boardId}/sprint${stateParam}`
      );
      return response.values;
    } catch (error) {
      if (error instanceof JiraApiErrorException) {
        throw error;
      }
      throw new JiraApiErrorException('Error al obtener sprints del board');
    }
  }

  /**
   * Obtiene los issues de un sprint
   */
  async getSprintIssues(
    sprintId: number,
    startAt: number = 0,
    maxResults: number = 50
  ): Promise<JiraSprintIssuesResponse> {
    try {
      const response = await this.request<JiraSprintIssuesResponse>(
        `/rest/agile/1.0/sprint/${sprintId}/issue?startAt=${startAt}&maxResults=${maxResults}`
      );
      return response;
    } catch (error) {
      if (error instanceof JiraApiErrorException) {
        throw error;
      }
      throw new JiraApiErrorException('Error al obtener issues del sprint');
    }
  }

  /**
   * Obtiene un issue específico
   */
  async getIssue(issueKey: string): Promise<JiraIssue> {
    try {
      const response = await this.request<JiraIssue>(
        `/rest/api/2/issue/${issueKey}?expand=renderedFields,changelog`
      );
      return response;
    } catch (error) {
      if (error instanceof JiraApiErrorException) {
        throw error;
      }
      throw new JiraApiErrorException(`Error al obtener issue ${issueKey}`);
    }
  }

  /**
   * Obtiene comentarios de un issue
   */
  async getIssueComments(issueKey: string): Promise<JiraCommentsResponse> {
    try {
      const response = await this.request<JiraCommentsResponse>(
        `/rest/api/2/issue/${issueKey}/comment`
      );
      return response;
    } catch (error) {
      if (error instanceof JiraApiErrorException) {
        throw error;
      }
      throw new JiraApiErrorException(`Error al obtener comentarios del issue ${issueKey}`);
    }
  }

  /**
   * Maneja errores
   */
  private handleError(error: any): JiraApiErrorException {
    const statusCode = error.response?.status;
    const errorData = error.response?.data;

    switch (statusCode) {
      case 401:
        return new JiraApiErrorException(
          'Token expirado o inválido. Re-autentica con OAuth.',
          statusCode,
          false
        );

      case 403:
        return new JiraApiErrorException(
          'No tienes permisos para acceder a este recurso.',
          statusCode,
          false
        );

      case 404:
        return new JiraApiErrorException('Recurso no encontrado.', statusCode, false);

      case 429:
        return new JiraApiErrorException('Límite de peticiones alcanzado.', statusCode, true);

      default: {
        const errorMessage = errorData?.errorMessages?.[0] || error.message || 'Error desconocido';

        return new JiraApiErrorException(
          errorMessage,
          statusCode,
          statusCode ? statusCode >= 500 : false
        );
      }
    }
  }
}
