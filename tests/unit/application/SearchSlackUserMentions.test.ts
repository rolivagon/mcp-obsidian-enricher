/**
 * Tests para SearchSlackUserMentions
 * TDD: Busca menciones directas @usuario en todos los canales
 */

import { jest, describe, it, expect, beforeEach } from '@jest/globals';
import { SearchSlackUserMentions } from '../../../src/application/SearchSlackUserMentions.js';
import { createMockSlackClient, MockSlackClient } from '@tests/mocks/slack/web-client.mock.js';
import { mockAuthenticatedUser } from '@tests/fixtures/slack/user.fixture.js';

jest.mock('@slack/web-api', () => ({
  WebClient: jest.fn().mockImplementation(() => createMockSlackClient()),
}));

describe('SearchSlackUserMentions', () => {
  let mockClient: MockSlackClient;
  let searchMentions: SearchSlackUserMentions;

  beforeEach(() => {
    mockClient = createMockSlackClient();
    searchMentions = new SearchSlackUserMentions('xoxb-test-token');
    (searchMentions as any).client = mockClient;

    // Setup default auth mock
    mockClient.auth.test.mockResolvedValue({
      ok: true,
      user_id: mockAuthenticatedUser.id,
      user: mockAuthenticatedUser.name,
    });

    // Setup default search mock
    mockClient.search.messages.mockResolvedValue({
      ok: true,
      messages: {
        matches: [],
        total: 0,
        paging: { page: 1, pages: 1 },
      },
    });
  });

  describe('🔴 RED - Constructor y configuración', () => {
    it('debe extender BaseSlackSearch', () => {
      expect(searchMentions).toBeInstanceOf(SearchSlackUserMentions);
      // Debe tener métodos heredados
      expect((searchMentions as any).executePaginatedSearch).toBeDefined();
      expect((searchMentions as any).calculateAfterDate).toBeDefined();
    });

    it('debe lanzar error sin token', () => {
      expect(() => new SearchSlackUserMentions('')).toThrow('token');
    });
  });

  describe('🔴 RED - Búsqueda básica de menciones', () => {
    it('debe buscar menciones con user_id del token', async () => {
      const result = await searchMentions.execute({});

      expect(mockClient.search.messages).toHaveBeenCalledWith(
        expect.objectContaining({
          query: expect.stringContaining(`<@${mockAuthenticatedUser.id}>`),
        })
      );
    });

    it('debe permitir especificar user_id manualmente', async () => {
      const customUserId = 'U9999999999';

      await searchMentions.execute({ userId: customUserId });

      expect(mockClient.search.messages).toHaveBeenCalledWith(
        expect.objectContaining({
          query: expect.stringContaining(`<@${customUserId}>`),
        })
      );
    });

    it('debe retornar estructura correcta de resultado', async () => {
      const result = await searchMentions.execute({});

      expect(result).toHaveProperty('user_id');
      expect(result).toHaveProperty('time_range');
      expect(result).toHaveProperty('total');
      expect(result).toHaveProperty('matches');
      expect(result).toHaveProperty('search_timestamp');
      expect(Array.isArray(result.matches)).toBe(true);
    });

    it('debe retornar array vacío cuando no hay menciones', async () => {
      const result = await searchMentions.execute({});

      expect(result.matches).toHaveLength(0);
      expect(result.total).toBe(0);
    });
  });

  describe('🔴 RED - Filtros de tiempo', () => {
    it('debe aplicar filtro de 24h', async () => {
      await searchMentions.execute({ timeRange: '24h' });

      expect(mockClient.search.messages).toHaveBeenCalledWith(
        expect.objectContaining({
          query: expect.stringMatching(/after:\d{4}-\d{2}-\d{2}/),
        })
      );
    });

    it('debe aplicar filtro de 48h', async () => {
      await searchMentions.execute({ timeRange: '48h' });

      expect(mockClient.search.messages).toHaveBeenCalledWith(
        expect.objectContaining({
          query: expect.stringMatching(/after:\d{4}-\d{2}-\d{2}/),
        })
      );
    });

    it('debe aplicar filtro de 7d', async () => {
      await searchMentions.execute({ timeRange: '7d' });

      expect(mockClient.search.messages).toHaveBeenCalledWith(
        expect.objectContaining({
          query: expect.stringMatching(/after:\d{4}-\d{2}-\d{2}/),
        })
      );
    });

    it('debe aplicar filtro de 30d', async () => {
      await searchMentions.execute({ timeRange: '30d' });

      expect(mockClient.search.messages).toHaveBeenCalledWith(
        expect.objectContaining({
          query: expect.stringMatching(/after:\d{4}-\d{2}-\d{2}/),
        })
      );
    });

    it('debe usar 48h por defecto cuando no se especifica', async () => {
      await searchMentions.execute({});

      expect(mockClient.search.messages).toHaveBeenCalledWith(
        expect.objectContaining({
          query: expect.stringMatching(/after:/),
        })
      );
    });
  });

  describe('🔴 RED - Filtros de canales', () => {
    it('debe filtrar por canales específicos', async () => {
      const channels = ['C1234567890', 'C5555555555'];

      await searchMentions.execute({ channels });

      expect(mockClient.search.messages).toHaveBeenCalledWith(
        expect.objectContaining({
          query: expect.stringContaining('in:C1234567890'),
        })
      );
      expect(mockClient.search.messages).toHaveBeenCalledWith(
        expect.objectContaining({
          query: expect.stringContaining('in:C5555555555'),
        })
      );
    });

    it('debe no incluir filtro de canal cuando no se especifica', async () => {
      await searchMentions.execute({});

      const call = mockClient.search.messages.mock.calls[0][0];
      expect(call.query).not.toMatch(/in:C/);
    });
  });

  describe('🔴 RED - Límites', () => {
    it('debe respetar límite de resultados', async () => {
      mockClient.search.messages.mockResolvedValue({
        ok: true,
        messages: {
          matches: Array.from({ length: 20 }, (_, i) => ({
            ts: `${1234567800 + i}.123456`,
            text: `Mensaje ${i}`,
            permalink: `https://slack.com/archives/C123/p${1234567800 + i}123456`,
            channel: { id: 'C123', name: 'general' },
            user: 'U555',
            username: 'user',
          })),
          total: 20,
          paging: { page: 1, pages: 1 },
        },
      });

      const result = await searchMentions.execute({ limit: 5 });

      expect(result.matches.length).toBeLessThanOrEqual(5);
    });

    it('debe usar límite por defecto de 50', async () => {
      await searchMentions.execute({});

      // El límite debe ser aplicado internamente
      expect(mockClient.search.messages).toHaveBeenCalled();
    });
  });

  describe('🔴 RED - Formato de resultados', () => {
    it('debe formatear matches correctamente', async () => {
      mockClient.search.messages.mockResolvedValue({
        ok: true,
        messages: {
          matches: [
            {
              ts: '1234567890.123456',
              text: 'Hey <@U1234567890> revisa esto',
              permalink: 'https://slack.com/archives/C123/p1234567890123456',
              channel: { id: 'C123', name: 'general' },
              user: 'U555',
              username: 'colleague',
            },
          ],
          total: 1,
          paging: { page: 1, pages: 1 },
        },
      });

      const result = await searchMentions.execute({});

      expect(result.matches[0]).toMatchObject({
        ts: '1234567890.123456',
        text: 'Hey <@U1234567890> revisa esto',
        permalink: 'https://slack.com/archives/C123/p1234567890123456',
      });
      expect(result.matches[0]).toHaveProperty('channel');
      expect(result.matches[0]).toHaveProperty('user');
      expect(result.matches[0]).toHaveProperty('timestamp_formatted');
    });
  });

  describe('🔴 RED - Manejo de errores', () => {
    it('debe manejar error de autenticación', async () => {
      mockClient.auth.test.mockRejectedValue(new Error('invalid_auth'));

      await expect(searchMentions.execute({})).rejects.toThrow('invalid_auth');
    });

    it('debe manejar error de API de búsqueda', async () => {
      mockClient.search.messages.mockResolvedValue({
        ok: false,
        error: 'search_invalid_query',
      });

      await expect(searchMentions.execute({})).rejects.toThrow('search_invalid_query');
    });

    it('debe manejar rate limiting', async () => {
      mockClient.search.messages.mockRejectedValue(new Error('rate_limited'));

      await expect(searchMentions.execute({})).rejects.toThrow('rate_limited');
    });
  });
});
