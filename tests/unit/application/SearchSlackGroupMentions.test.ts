/**
 * Tests para SearchSlackGroupMentions
 * TDD: Busca menciones de grupos de usuarios donde participa el usuario
 */

import { jest, describe, it, expect, beforeEach } from '@jest/globals';
import { SearchSlackGroupMentions } from '../../../src/application/SearchSlackGroupMentions.js';
import { createMockSlackClient, MockSlackClient } from '@tests/mocks/slack/web-client.mock.js';
import { mockAuthenticatedUser } from '@tests/fixtures/slack/user.fixture.js';

jest.mock('@slack/web-api', () => ({
  WebClient: jest.fn().mockImplementation(() => createMockSlackClient()),
}));

describe('SearchSlackGroupMentions', () => {
  let mockClient: MockSlackClient;
  let searchGroups: SearchSlackGroupMentions;

  beforeEach(() => {
    mockClient = createMockSlackClient();
    searchGroups = new SearchSlackGroupMentions('xoxb-test-token');
    (searchGroups as any).client = mockClient;

    // Setup default auth mock
    mockClient.auth.test.mockResolvedValue({
      ok: true,
      user_id: mockAuthenticatedUser.id,
      user: mockAuthenticatedUser.name,
    });

    // Setup default usergroups.list mock
    mockClient.usergroups.list.mockResolvedValue({
      ok: true,
      usergroups: [],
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

  describe('🔴 RED - Obtención de grupos', () => {
    it('debe listar grupos incluyendo usuarios', async () => {
      await searchGroups.execute({});

      expect(mockClient.usergroups.list).toHaveBeenCalledWith(
        expect.objectContaining({
          include_users: true,
        })
      );
    });

    it('debe filtrar grupos donde el usuario es miembro', async () => {
      mockClient.usergroups.list.mockResolvedValue({
        ok: true,
        usergroups: [
          { id: 'S123', users: [mockAuthenticatedUser.id], name: 'group-1' },
          { id: 'S456', users: ['other-user'], name: 'group-2' },
        ],
      });

      await searchGroups.execute({});

      // Debe buscar mención del grupo S123
      expect(mockClient.search.messages).toHaveBeenCalledWith(
        expect.objectContaining({
          query: expect.stringContaining('<!subteam^S123>'),
        })
      );
      // No debe buscar el grupo S456
      expect(mockClient.search.messages).not.toHaveBeenCalledWith(
        expect.objectContaining({
          query: expect.stringContaining('<!subteam^S456>'),
        })
      );
    });

    it('debe retornar vacío si el usuario no está en ningún grupo', async () => {
      mockClient.usergroups.list.mockResolvedValue({
        ok: true,
        usergroups: [{ id: 'S456', users: ['other'], name: 'other' }],
      });

      const result = await searchGroups.execute({});

      expect(result.matches).toHaveLength(0);
      expect(result.groups_detected).toHaveLength(0);
    });
  });

  describe('🔴 RED - Búsqueda de menciones de grupo', () => {
    it('debe combinar múltiples IDs de grupo con OR', async () => {
      mockClient.usergroups.list.mockResolvedValue({
        ok: true,
        usergroups: [
          { id: 'S1', users: [mockAuthenticatedUser.id], name: 'g1' },
          { id: 'S2', users: [mockAuthenticatedUser.id], name: 'g2' },
        ],
      });

      await searchGroups.execute({});

      expect(mockClient.search.messages).toHaveBeenCalledWith(
        expect.objectContaining({
          query: expect.stringContaining('<!subteam^S1> OR <!subteam^S2>'),
        })
      );
    });

    it('debe aplicar filtros de tiempo y exclusión de DMs', async () => {
      mockClient.usergroups.list.mockResolvedValue({
        ok: true,
        usergroups: [{ id: 'S1', users: [mockAuthenticatedUser.id], name: 'g1' }],
      });

      await searchGroups.execute({ timeRange: '24h' });

      const query = mockClient.search.messages.mock.calls[0][0].query;
      expect(query).toContain('after:');
      expect(query).toContain('-is:dm');
      expect(query).toContain('-is:mpim');
    });
  });

  describe('🔴 RED - Estructura de resultado', () => {
    it('debe incluir grupos detectados y sus nombres', async () => {
      mockClient.usergroups.list.mockResolvedValue({
        ok: true,
        usergroups: [
          { id: 'S1', users: [mockAuthenticatedUser.id], name: 'engineering' },
        ],
      });

      const result = await searchGroups.execute({});

      expect(result.groups_detected).toContainEqual({ id: 'S1', name: 'engineering' });
    });

    it('debe retornar estructura completa', async () => {
      const result = await searchGroups.execute({});

      expect(result).toHaveProperty('user_id');
      expect(result).toHaveProperty('groups_detected');
      expect(result).toHaveProperty('total');
      expect(result).toHaveProperty('matches');
    });
  });

  describe('🔴 RED - Manejo de errores', () => {
    it('debe manejar error al listar grupos', async () => {
      mockClient.usergroups.list.mockResolvedValue({
        ok: false,
        error: 'missing_scope',
      });

      await expect(searchGroups.execute({})).rejects.toThrow('missing_scope');
    });
  });
});
