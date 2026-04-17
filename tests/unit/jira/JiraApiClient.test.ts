/**
 * Tests para JiraApiClient
 */

import axios from 'axios';
import {
  JiraApiClient,
  JiraApiErrorException,
} from '../../../src/infrastructure/jira/JiraApiClient.js';

// Mock de axios
jest.mock('axios');
const mockedAxios = axios as jest.Mocked<typeof axios>;

describe('JiraApiClient', () => {
  let client: JiraApiClient;
  const mockCreate = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();

    // Setup axios mock
    mockedAxios.create.mockReturnValue({
      get: jest.fn(),
      interceptors: {
        response: {
          use: jest.fn(),
        },
      },
    } as any);

    client = new JiraApiClient('test.atlassian.net', 'test@example.com', 'test-token');
  });

  describe('constructor', () => {
    it('debe crear instancia con configuración correcta', () => {
      expect(mockedAxios.create).toHaveBeenCalledWith(
        expect.objectContaining({
          baseURL: 'https://test.atlassian.net',
          timeout: 30000,
        })
      );
    });
  });

  describe('getBoardSprints', () => {
    it('debe retornar lista de sprints', async () => {
      const mockSprints = [
        { id: 1, name: 'Sprint 1', state: 'active' },
        { id: 2, name: 'Sprint 2', state: 'future' },
      ];

      const mockClient = mockedAxios.create.mock.results[0].value;
      mockClient.get.mockResolvedValueOnce({
        data: {
          values: mockSprints,
          maxResults: 50,
          startAt: 0,
          total: 2,
          isLast: true,
        },
      });

      const result = await client.getBoardSprints(42, 'active');

      expect(result).toEqual(mockSprints);
      expect(mockClient.get).toHaveBeenCalledWith('/rest/agile/1.0/board/42/sprint', {
        params: { state: 'active' },
      });
    });

    it('debe soportar state=all sin filtro', async () => {
      const mockClient = mockedAxios.create.mock.results[0].value;
      mockClient.get.mockResolvedValueOnce({
        data: {
          values: [],
          maxResults: 50,
          startAt: 0,
          total: 0,
          isLast: true,
        },
      });

      await client.getBoardSprints(42, 'all');

      expect(mockClient.get).toHaveBeenCalledWith('/rest/agile/1.0/board/42/sprint', {
        params: {},
      });
    });
  });

  describe('getSprintIssues', () => {
    it('debe retornar issues del sprint con paginación', async () => {
      const mockIssues = [
        { id: '10001', key: 'T12-1', fields: { summary: 'Issue 1' } },
        { id: '10002', key: 'T12-2', fields: { summary: 'Issue 2' } },
      ];

      const mockClient = mockedAxios.create.mock.results[0].value;
      mockClient.get.mockResolvedValueOnce({
        data: {
          issues: mockIssues,
          maxResults: 50,
          startAt: 0,
          total: 2,
        },
      });

      const result = await client.getSprintIssues(123, 0, 50);

      expect(result.issues).toEqual(mockIssues);
      expect(mockClient.get).toHaveBeenCalledWith('/rest/agile/1.0/sprint/123/issue', {
        params: { startAt: 0, maxResults: 50 },
      });
    });
  });

  describe('getIssue', () => {
    it('debe retornar detalles del issue', async () => {
      const mockIssue = {
        id: '10001',
        key: 'T12-2850',
        fields: {
          summary: 'Test issue',
          status: { name: 'En Curso' },
        },
      };

      const mockClient = mockedAxios.create.mock.results[0].value;
      mockClient.get.mockResolvedValueOnce({ data: mockIssue });

      const result = await client.getIssue('T12-2850');

      expect(result).toEqual(mockIssue);
      expect(mockClient.get).toHaveBeenCalledWith('/rest/api/2/issue/T12-2850', {
        params: { expand: 'renderedFields,changelog' },
      });
    });
  });

  describe('getIssueComments', () => {
    it('debe retornar comentarios del issue', async () => {
      const mockComments = {
        comments: [{ id: '1', body: 'Comment 1', author: { displayName: 'User 1' } }],
        maxResults: 50,
        total: 1,
        startAt: 0,
      };

      const mockClient = mockedAxios.create.mock.results[0].value;
      mockClient.get.mockResolvedValueOnce({ data: mockComments });

      const result = await client.getIssueComments('T12-2850');

      expect(result).toEqual(mockComments);
      expect(mockClient.get).toHaveBeenCalledWith('/rest/api/2/issue/T12-2850/comment');
    });
  });

  describe('manejo de errores', () => {
    it('debe lanzar error amigable para 401', async () => {
      const mockClient = mockedAxios.create.mock.results[0].value;
      const error = new Error('Unauthorized') as any;
      error.response = { status: 401, data: {} };
      mockClient.get.mockRejectedValueOnce(error);

      // Simular el interceptor de error
      const interceptor = mockClient.interceptors.response.use.mock.calls[0][1];
      const handledError = interceptor(error);

      expect(handledError).toBeInstanceOf(JiraApiErrorException);
      expect(handledError.message).toContain('autenticación');
    });

    it('debe lanzar error amigable para 429', async () => {
      const mockClient = mockedAxios.create.mock.results[0].value;
      const error = new Error('Too Many Requests') as any;
      error.response = { status: 429, data: {} };
      mockClient.get.mockRejectedValueOnce(error);

      const interceptor = mockClient.interceptors.response.use.mock.calls[0][1];
      const handledError = interceptor(error);

      expect(handledError).toBeInstanceOf(JiraApiErrorException);
      expect(handledError.message).toContain('Límite de peticiones');
      expect(handledError.isRetryable).toBe(true);
    });

    it('debe lanzar error amigable para 503', async () => {
      const mockClient = mockedAxios.create.mock.results[0].value;
      const error = new Error('Service Unavailable') as any;
      error.response = { status: 503, data: {} };
      mockClient.get.mockRejectedValueOnce(error);

      const interceptor = mockClient.interceptors.response.use.mock.calls[0][1];
      const handledError = interceptor(error);

      expect(handledError).toBeInstanceOf(JiraApiErrorException);
      expect(handledError.message).toContain('Jira no disponible');
      expect(handledError.isRetryable).toBe(true);
    });

    it('debe lanzar error amigable para 404', async () => {
      const mockClient = mockedAxios.create.mock.results[0].value;
      const error = new Error('Not Found') as any;
      error.response = { status: 404, data: {} };
      mockClient.get.mockRejectedValueOnce(error);

      const interceptor = mockClient.interceptors.response.use.mock.calls[0][1];
      const handledError = interceptor(error);

      expect(handledError).toBeInstanceOf(JiraApiErrorException);
      expect(handledError.message).toContain('no encontrado');
    });
  });

  describe('healthCheck', () => {
    it('debe retornar true cuando Jira responde', async () => {
      const mockClient = mockedAxios.create.mock.results[0].value;
      mockClient.get.mockResolvedValueOnce({ data: {} });

      const result = await client.healthCheck();

      expect(result).toBe(true);
    });

    it('debe retornar false cuando Jira no responde', async () => {
      const mockClient = mockedAxios.create.mock.results[0].value;
      mockClient.get.mockRejectedValueOnce(new Error('Network error'));

      const result = await client.healthCheck();

      expect(result).toBe(false);
    });
  });
});
