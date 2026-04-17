/**
 * Tests para SearchSlackChannelAnnouncements
 * TDD: Busca anuncios @channel, @here, @everyone en canales del usuario
 */

import { jest, describe, it, expect, beforeEach } from '@jest/globals';
import { SearchSlackChannelAnnouncements } from '../../../src/application/SearchSlackChannelAnnouncements.js';
import { createMockSlackClient, MockSlackClient } from '@tests/mocks/slack/web-client.mock.js';
import { mockAuthenticatedUser } from '@tests/fixtures/slack/user.fixture.js';

jest.mock('@slack/web-api', () => ({
  WebClient: jest.fn().mockImplementation(() => createMockSlackClient()),
}));

describe('SearchSlackChannelAnnouncements', () => {
  let mockClient: MockSlackClient;
  let searchAnnouncements: SearchSlackChannelAnnouncements;

  beforeEach(() => {
    mockClient = createMockSlackClient();
    searchAnnouncements = new SearchSlackChannelAnnouncements('xoxb-test-token');
    (searchAnnouncements as any).client = mockClient;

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

  describe('🔴 RED - Búsqueda de anuncios', () => {
    it('debe buscar <!channel>, <!here> y <!everyone>', async () => {
      await searchAnnouncements.execute({});

      expect(mockClient.search.messages).toHaveBeenCalledWith(
        expect.objectContaining({
          query: expect.stringContaining('<!channel> OR <!here> OR <!everyone>'),
        })
      );
    });

    it('debe excluir DMs', async () => {
      await searchAnnouncements.execute({});

      const query = mockClient.search.messages.mock.calls[0][0].query;
      expect(query).toContain('-is:dm');
      expect(query).toContain('-is:mpim');
    });

    it('debe aplicar filtros de tiempo (48h por defecto)', async () => {
      await searchAnnouncements.execute({});

      const query = mockClient.search.messages.mock.calls[0][0].query;
      expect(query).toContain('after:');
    });
  });

  describe('🔴 RED - Filtros específicos', () => {
    it('debe permitir filtrar por canales específicos', async () => {
      await searchAnnouncements.execute({ channels: ['C123'] });

      const query = mockClient.search.messages.mock.calls[0][0].query;
      expect(query).toContain('in:C123');
    });
  });

  describe('🔴 RED - Estructura de resultado', () => {
    it('debe retornar estructura completa', async () => {
      const result = await searchAnnouncements.execute({});

      expect(result).toHaveProperty('user_id');
      expect(result).toHaveProperty('time_range');
      expect(result).toHaveProperty('total');
      expect(result).toHaveProperty('matches');
    });

    it('debe formatear mensajes encontrados', async () => {
       mockClient.search.messages.mockResolvedValue({
        ok: true,
        messages: {
          matches: [{
            ts: '1234567890.123456',
            text: '<!channel> Hola a todos!',
            permalink: 'https://slack.com/archives/C123/p1234567890123456',
            channel: { id: 'C123', name: 'general' },
            user: 'U555',
            username: 'admin',
          }],
          total: 1,
          paging: { page: 1, pages: 1 },
        },
      });

      const result = await searchAnnouncements.execute({});

      expect(result.matches[0]).toMatchObject({
        ts: '1234567890.123456',
        text: '<!channel> Hola a todos!',
        type: 'announcement',
      });
    });
  });
});
