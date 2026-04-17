/**
 * Tests para BaseSlackSearch - Clase base para búsquedas en Slack
 * TDD: Tests primero, luego implementación
 */

import { jest, describe, it, expect, beforeEach } from '@jest/globals';
import { BaseSlackSearch } from '../../../src/application/BaseSlackSearch.js';
import { createMockSlackClient, MockSlackClient } from '@tests/mocks/slack/web-client.mock.js';
import { mockAuthenticatedUser } from '@tests/fixtures/slack/user.fixture.js';

jest.mock('@slack/web-api', () => ({
  WebClient: jest.fn().mockImplementation(() => createMockSlackClient()),
}));

describe('BaseSlackSearch', () => {
  let mockClient: MockSlackClient;
  let baseSearch: BaseSlackSearch;

  beforeEach(() => {
    mockClient = createMockSlackClient();
    baseSearch = new BaseSlackSearch('xoxb-test-token');
    (baseSearch as any).client = mockClient;

    // Setup default auth mock
    mockClient.auth.test.mockResolvedValue({
      ok: true,
      user_id: mockAuthenticatedUser.id,
      user: mockAuthenticatedUser.name,
    });
  });

  describe('🔴 RED - Constructor y autenticación', () => {
    it('debe lanzar error cuando no hay token', () => {
      expect(() => new BaseSlackSearch('')).toThrow('token');
    });

    it('debe inicializar cliente WebClient con token', () => {
      const search = new BaseSlackSearch('xoxb-valid-token');
      expect(search).toBeDefined();
      expect((search as any).token).toBe('xoxb-valid-token');
    });

    it('debe obtener user_id del token actual', async () => {
      mockClient.auth.test.mockResolvedValue({
        ok: true,
        user_id: 'U123456',
        user: 'testuser',
      });

      const userId = await (baseSearch as any).getAuthUserId();
      expect(userId).toBe('U123456');
    });

    it('debe manejar error de autenticación', async () => {
      mockClient.auth.test.mockRejectedValue(new Error('invalid_auth'));

      await expect((baseSearch as any).getAuthUserId()).rejects.toThrow('invalid_auth');
    });
  });

  describe('🔴 RED - Paginación de búsquedas', () => {
    it('debe ejecutar búsqueda paginada básica', async () => {
      mockClient.search.messages.mockResolvedValue({
        ok: true,
        messages: {
          matches: [],
          total: 0,
          paging: { page: 1, pages: 1 },
        },
      });

      const results = await (baseSearch as any).executePaginatedSearch('test query', 10);

      expect(results).toBeDefined();
      expect(results.matches).toEqual([]);
      expect(results.total).toBe(0);
    });

    it('debe paginar múltiples páginas de resultados', async () => {
      mockClient.search.messages
        .mockResolvedValueOnce({
          ok: true,
          messages: {
            matches: [{ ts: '1', text: 'msg1' }],
            total: 3,
            paging: { page: 1, pages: 3 },
          },
        })
        .mockResolvedValueOnce({
          ok: true,
          messages: {
            matches: [{ ts: '2', text: 'msg2' }],
            total: 3,
            paging: { page: 2, pages: 3 },
          },
        })
        .mockResolvedValueOnce({
          ok: true,
          messages: {
            matches: [{ ts: '3', text: 'msg3' }],
            total: 3,
            paging: { page: 3, pages: 3 },
          },
        });

      const results = await (baseSearch as any).executePaginatedSearch('query', 10);

      expect(results.matches).toHaveLength(3);
      expect(mockClient.search.messages).toHaveBeenCalledTimes(3);
    });

    it('debe respetar límite máximo de resultados', async () => {
      mockClient.search.messages.mockResolvedValue({
        ok: true,
        messages: {
          matches: [
            { ts: '1', text: 'msg1' },
            { ts: '2', text: 'msg2' },
            { ts: '3', text: 'msg3' },
          ],
          total: 100,
          paging: { page: 1, pages: 5 },
        },
      });

      const results = await (baseSearch as any).executePaginatedSearch('query', 2);

      expect(results.matches).toHaveLength(2);
    });

    it('debe lanzar error cuando la API retorna error', async () => {
      mockClient.search.messages.mockResolvedValue({
        ok: false,
        error: 'rate_limited',
      });

      await expect((baseSearch as any).executePaginatedSearch('query', 10)).rejects.toThrow(
        'rate_limited'
      );
    });
  });

  describe('🔴 RED - Cálculo de fechas', () => {
    it('debe calcular fecha correctamente para 24h', () => {
      const date = (baseSearch as any).calculateAfterDate('24h');
      const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000);
      expect(date).toBe(yesterday.toISOString().split('T')[0]);
    });

    it('debe calcular fecha correctamente para 48h', () => {
      const date = (baseSearch as any).calculateAfterDate('48h');
      const twoDaysAgo = new Date(Date.now() - 48 * 60 * 60 * 1000);
      expect(date).toBe(twoDaysAgo.toISOString().split('T')[0]);
    });

    it('debe calcular fecha correctamente para 7d', () => {
      const date = (baseSearch as any).calculateAfterDate('7d');
      const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
      expect(date).toBe(weekAgo.toISOString().split('T')[0]);
    });

    it('debe calcular fecha correctamente para 30d', () => {
      const date = (baseSearch as any).calculateAfterDate('30d');
      const monthAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
      expect(date).toBe(monthAgo.toISOString().split('T')[0]);
    });

    it('debe retornar null para rango inválido', () => {
      const date = (baseSearch as any).calculateAfterDate('invalid');
      expect(date).toBeNull();
    });
  });

  describe('🔴 RED - Formateo de mensajes', () => {
    it('debe formatear timestamp correctamente', () => {
      const formatted = (baseSearch as any).formatTimestamp('1234567890.123456');
      expect(formatted).toMatch(/^\d{4}-\d{2}-\d{2}/);
    });

    it('debe formatear mensaje de búsqueda correctamente', () => {
      const match = {
        ts: '1234567890.123456',
        text: 'Test message',
        permalink: 'https://slack.com/archives/C123/p1234567890123456',
        channel: { id: 'C123', name: 'general' },
        user: 'U123',
        username: 'testuser',
      };

      const formatted = (baseSearch as any).formatSearchMatch(match, 'direct');

      expect(formatted).toMatchObject({
        ts: '1234567890.123456',
        text: 'Test message',
        permalink: 'https://slack.com/archives/C123/p1234567890123456',
        type: 'direct',
      });
      expect(formatted).toHaveProperty('channel');
      expect(formatted).toHaveProperty('user');
      expect(formatted).toHaveProperty('timestamp_formatted');
    });
  });

  describe('🔴 RED - Utilidades comunes', () => {
    it('debe validar que hay token antes de operar', async () => {
      const searchWithoutToken = new BaseSlackSearch('test-token');
      (searchWithoutToken as any).token = '';

      await expect((searchWithoutToken as any).validateToken()).rejects.toThrow('token');
    });

    it('debe permitir ejecutar con token válido', async () => {
      await expect((baseSearch as any).validateToken()).resolves.not.toThrow();
    });
  });
});
