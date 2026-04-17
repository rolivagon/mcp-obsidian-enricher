/**
 * Tests para SearchSlackChannelMentions
 * TDD: Busca menciones @usuario obligando a filtrar por canales
 */

import { jest, describe, it, expect, beforeEach } from '@jest/globals';
import { SearchSlackChannelMentions } from '../../../src/application/SearchSlackChannelMentions.js';
import { createMockSlackClient, MockSlackClient } from '@tests/mocks/slack/web-client.mock.js';
import { mockAuthenticatedUser } from '@tests/fixtures/slack/user.fixture.js';

jest.mock('@slack/web-api', () => ({
  WebClient: jest.fn().mockImplementation(() => createMockSlackClient()),
}));

describe('SearchSlackChannelMentions', () => {
  let mockClient: MockSlackClient;
  let searchChannelMentions: SearchSlackChannelMentions;

  beforeEach(() => {
    mockClient = createMockSlackClient();
    searchChannelMentions = new SearchSlackChannelMentions('xoxb-test-token');
    (searchChannelMentions as any).client = mockClient;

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

  describe('🔴 RED - Validación de canales', () => {
    it('debe lanzar error si no se proporcionan canales', async () => {
      await expect(searchChannelMentions.execute({ channels: [] }))
        .rejects.toThrow('At least one channel ID is required');
      
      await expect(searchChannelMentions.execute({}))
        .rejects.toThrow('At least one channel ID is required');
    });

    it('debe ejecutar búsqueda si se proporcionan canales', async () => {
      const result = await searchChannelMentions.execute({ channels: ['C123'] });
      expect(result).toBeDefined();
      expect(mockClient.search.messages).toHaveBeenCalled();
    });
  });

  describe('🔴 RED - Búsqueda en canales', () => {
    it('debe incluir mención del usuario y filtros de canal', async () => {
      await searchChannelMentions.execute({ channels: ['C1', 'C2'] });

      const query = mockClient.search.messages.mock.calls[0][0].query;
      expect(query).toContain(`<@${mockAuthenticatedUser.id}>`);
      expect(query).toContain('in:C1');
      expect(query).toContain('in:C2');
    });
  });
});
