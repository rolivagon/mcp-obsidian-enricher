/**
 * Tests para SearchSlackDmMessages
 * TDD: Busca mensajes en DMs del usuario usando conversations.list + conversations.history
 */

import { jest, describe, it, expect, beforeEach } from '@jest/globals';
import { SearchSlackDmMessages } from '../../../src/application/SearchSlackDmMessages.js';
import { createMockSlackClient, MockSlackClient } from '@tests/mocks/slack/web-client.mock.js';
import { mockAuthenticatedUser } from '@tests/fixtures/slack/user.fixture.js';

jest.mock('@slack/web-api', () => ({
  WebClient: jest.fn().mockImplementation(() => createMockSlackClient()),
}));

describe('SearchSlackDmMessages', () => {
  let mockClient: MockSlackClient;
  let searchDms: SearchSlackDmMessages;

  beforeEach(() => {
    mockClient = createMockSlackClient();
    searchDms = new SearchSlackDmMessages('xoxb-test-token');
    (searchDms as any).client = mockClient;

    // Setup default auth mock
    mockClient.auth.test.mockResolvedValue({
      ok: true,
      user_id: mockAuthenticatedUser.id,
      user: mockAuthenticatedUser.name,
    });

    // Setup default conversations.list (no DMs)
    mockClient.conversations.list.mockResolvedValue({
      ok: true,
      channels: [],
    });

    // Setup default conversations.history
    mockClient.conversations.history.mockResolvedValue({
      ok: true,
      messages: [],
    });
  });

  describe('🔴 RED - Constructor y configuración', () => {
    it('debe extender BaseSlackSearch', () => {
      expect(searchDms).toBeInstanceOf(SearchSlackDmMessages);
    });

    it('debe lanzar error sin token', () => {
      expect(() => new SearchSlackDmMessages('')).toThrow('token');
    });
  });

  describe('🔴 RED - Obtención de DMs', () => {
    it('debe listar conversaciones de tipo im (DMs)', async () => {
      mockClient.conversations.list.mockResolvedValue({
        ok: true,
        channels: [
          { id: 'D123', is_im: true, user: 'U555' },
          { id: 'D456', is_im: true, user: 'U666' },
        ],
      });

      await searchDms.execute({});

      expect(mockClient.conversations.list).toHaveBeenCalledWith(
        expect.objectContaining({
          types: 'im',
        })
      );
    });

    it('debe incluir MPIMs (group DMs) cuando se solicita', async () => {
      mockClient.conversations.list.mockResolvedValue({
        ok: true,
        channels: [{ id: 'G123', is_mpim: true }],
      });

      await searchDms.execute({ includeMpim: true });

      expect(mockClient.conversations.list).toHaveBeenCalledWith(
        expect.objectContaining({
          types: 'im,mpim',
        })
      );
    });

    it('debe retornar array vacío cuando no hay DMs', async () => {
      mockClient.conversations.list.mockResolvedValue({
        ok: true,
        channels: [],
      });

      const result = await searchDms.execute({});

      expect(result.matches).toHaveLength(0);
      expect(result.total).toBe(0);
    });
  });

  describe('🔴 RED - Historial de mensajes', () => {
    it('debe obtener historial de cada DM', async () => {
      mockClient.conversations.list.mockResolvedValue({
        ok: true,
        channels: [{ id: 'D123', is_im: true, user: 'U555' }],
      });

      mockClient.conversations.history.mockResolvedValue({
        ok: true,
        messages: [{ ts: '1234567890.123456', text: 'Hola', user: 'U555' }],
      });

      const result = await searchDms.execute({});

      expect(mockClient.conversations.history).toHaveBeenCalledWith(
        expect.objectContaining({
          channel: 'D123',
        })
      );
      expect(result.matches).toHaveLength(1);
    });

    it('debe aplicar filtro de tiempo a conversations.history', async () => {
      mockClient.conversations.list.mockResolvedValue({
        ok: true,
        channels: [{ id: 'D123', is_im: true, user: 'U555' }],
      });

      await searchDms.execute({ timeRange: '24h' });

      expect(mockClient.conversations.history).toHaveBeenCalledWith(
        expect.objectContaining({
          oldest: expect.any(String),
        })
      );
    });

    it('debe limitar mensajes por DM', async () => {
      mockClient.conversations.list.mockResolvedValue({
        ok: true,
        channels: [{ id: 'D123', is_im: true, user: 'U555' }],
      });

      await searchDms.execute({ limit: 10 });

      expect(mockClient.conversations.history).toHaveBeenCalledWith(
        expect.objectContaining({
          limit: 10,
        })
      );
    });

    it('debe obtener historial de múltiples DMs', async () => {
      mockClient.conversations.list.mockResolvedValue({
        ok: true,
        channels: [
          { id: 'D123', is_im: true, user: 'U555' },
          { id: 'D456', is_im: true, user: 'U666' },
        ],
      });

      mockClient.conversations.history
        .mockResolvedValueOnce({
          ok: true,
          messages: [{ ts: '1', text: 'Msg 1', user: 'U555' }],
        })
        .mockResolvedValueOnce({
          ok: true,
          messages: [{ ts: '2', text: 'Msg 2', user: 'U666' }],
        });

      const result = await searchDms.execute({});

      expect(mockClient.conversations.history).toHaveBeenCalledTimes(2);
      expect(result.matches).toHaveLength(2);
    });
  });

  describe('🔴 RED - Formato de resultados', () => {
    it('debe formatear mensajes correctamente', async () => {
      mockClient.conversations.list.mockResolvedValue({
        ok: true,
        channels: [{ id: 'D123', is_im: true, user: 'U555' }],
      });

      mockClient.conversations.history.mockResolvedValue({
        ok: true,
        messages: [
          {
            ts: '1234567890.123456',
            text: 'Mensaje de prueba',
            user: 'U555',
          },
        ],
      });

      mockClient.users.info.mockResolvedValue({
        ok: true,
        user: { id: 'U555', name: 'colleague', real_name: 'Colleague Name' },
      });

      const result = await searchDms.execute({});

      expect(result.matches[0]).toMatchObject({
        ts: '1234567890.123456',
        text: 'Mensaje de prueba',
      });
      expect(result.matches[0]).toHaveProperty('dm_id', 'D123');
      expect(result.matches[0]).toHaveProperty('user');
      expect(result.matches[0]).toHaveProperty('timestamp_formatted');
    });

    it('debe incluir información del usuario en DMs', async () => {
      mockClient.conversations.list.mockResolvedValue({
        ok: true,
        channels: [{ id: 'D123', is_im: true, user: 'U555' }],
      });

      mockClient.conversations.history.mockResolvedValue({
        ok: true,
        messages: [{ ts: '1', text: 'Hola', user: 'U555' }],
      });

      mockClient.users.info.mockResolvedValue({
        ok: true,
        user: { id: 'U555', name: 'john', real_name: 'John Doe' },
      });

      const result = await searchDms.execute({});

      expect(result.matches[0].user).toMatchObject({
        id: 'U555',
        name: 'john',
      });
    });

    it('debe marcar mensajes enviados por el usuario autenticado', async () => {
      mockClient.conversations.list.mockResolvedValue({
        ok: true,
        channels: [{ id: 'D123', is_im: true, user: 'U555' }],
      });

      mockClient.conversations.history.mockResolvedValue({
        ok: true,
        messages: [
          { ts: '1234567891.000000', text: 'Msg del usuario', user: mockAuthenticatedUser.id },
          { ts: '1234567890.000000', text: 'Msg de otro', user: 'U555' },
        ],
      });

      mockClient.users.info.mockResolvedValue({
        ok: true,
        user: { id: 'U555', name: 'colleague' },
      });

      const result = await searchDms.execute({});

      // Orden descendente por ts: el de '...91' va primero
      expect(result.matches[0].is_from_me).toBe(true);
      expect(result.matches[1].is_from_me).toBe(false);
    });
  });

  describe('🔴 RED - Filtros de tiempo', () => {
    it('debe calcular timestamp oldest correctamente para 24h', async () => {
      mockClient.conversations.list.mockResolvedValue({
        ok: true,
        channels: [{ id: 'D123', is_im: true, user: 'U555' }],
      });

      await searchDms.execute({ timeRange: '24h' });

      const call = mockClient.conversations.history.mock.calls[0][0];
      const oldest = parseFloat(call.oldest);
      const oneDayAgo = Date.now() / 1000 - 24 * 60 * 60;

      expect(oldest).toBeGreaterThan(oneDayAgo - 10);
      expect(oldest).toBeLessThan(oneDayAgo + 10);
    });
  });

  describe('🔴 RED - Manejo de errores', () => {
    it('debe manejar error al listar conversaciones', async () => {
      mockClient.conversations.list.mockResolvedValue({
        ok: false,
        error: 'channel_not_found',
      });

      await expect(searchDms.execute({})).rejects.toThrow('channel_not_found');
    });

    it('debe manejar error al obtener historial de un DM', async () => {
      mockClient.conversations.list.mockResolvedValue({
        ok: true,
        channels: [{ id: 'D123', is_im: true, user: 'U555' }],
      });

      mockClient.conversations.history.mockResolvedValue({
        ok: false,
        error: 'not_in_channel',
      });

      // Debe continuar con otros DMs o retornar error
      await expect(searchDms.execute({})).rejects.toThrow('not_in_channel');
    });

    it('debe continuar si un DM específico falla', async () => {
      mockClient.conversations.list.mockResolvedValue({
        ok: true,
        channels: [
          { id: 'D123', is_im: true, user: 'U555' },
          { id: 'D456', is_im: true, user: 'U666' },
        ],
      });

      mockClient.conversations.history
        .mockRejectedValueOnce(new Error('not_in_channel'))
        .mockResolvedValueOnce({
          ok: true,
          messages: [{ ts: '1', text: 'Msg', user: 'U666' }],
        });

      // Debe ser configurable el comportamiento
      const result = await searchDms.execute({ skipErrors: true });

      expect(result.matches).toHaveLength(1);
    });
  });

  describe('🔴 RED - Estructura de resultado', () => {
    it('debe retornar estructura correcta', async () => {
      mockClient.conversations.list.mockResolvedValue({
        ok: true,
        channels: [],
      });

      const result = await searchDms.execute({});

      expect(result).toHaveProperty('user_id');
      expect(result).toHaveProperty('time_range');
      expect(result).toHaveProperty('search_timestamp');
      expect(result).toHaveProperty('total');
      expect(result).toHaveProperty('matches');
      expect(result).toHaveProperty('dm_count');
      expect(Array.isArray(result.matches)).toBe(true);
    });
  });
});
