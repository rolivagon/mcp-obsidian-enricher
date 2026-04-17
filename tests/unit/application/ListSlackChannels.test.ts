import { jest, describe, it, expect, beforeEach } from '@jest/globals';
import { ListSlackChannels } from '../../../src/application/ListSlackChannels.js';
import { createMockSlackClient, MockSlackClient } from '@tests/mocks/slack/web-client.mock.js';
import {
  mockChannelsList,
  mockPublicChannel,
  mockPrivateChannel,
  mockDirectMessage,
  mockArchivedChannel,
} from '@tests/fixtures/slack/channel.fixture.js';

jest.mock('@slack/web-api', () => ({
  WebClient: jest.fn().mockImplementation(() => createMockSlackClient()),
}));

describe('ListSlackChannels', () => {
  let useCase: ListSlackChannels;
  let mockClient: MockSlackClient;

  beforeEach(() => {
    mockClient = createMockSlackClient();
    useCase = new ListSlackChannels('xoxb-test-token');
    (useCase as any).client = mockClient;
  });

  describe('execute', () => {
    it('debe listar todos los canales accesibles (publicos, privados, DMs)', async () => {
      mockClient.users.conversations.mockResolvedValue({
        ok: true,
        channels: mockChannelsList,
      });

      const result = await useCase.execute({});

      expect(result).toBeDefined();
      expect(result.channels).toHaveLength(mockChannelsList.length);
      expect(mockClient.users.conversations).toHaveBeenCalledWith(
        expect.objectContaining({
          types: expect.stringContaining('public_channel'),
        })
      );
    });

    it('debe retornar formato JSON estructurado con metadata', async () => {
      mockClient.users.conversations.mockResolvedValue({
        ok: true,
        channels: [mockPublicChannel, mockPrivateChannel],
      });

      const result = await useCase.execute({});

      expect(result).toHaveProperty('channels');
      expect(result).toHaveProperty('pagination');
      expect(result).toHaveProperty('total');
      expect(Array.isArray(result.channels)).toBe(true);

      // Verificar estructura de cada canal
      const channel = result.channels[0];
      expect(channel).toHaveProperty('id');
      expect(channel).toHaveProperty('name');
      expect(channel).toHaveProperty('type');
      expect(channel).toHaveProperty('is_private');
      expect(channel).toHaveProperty('is_archived');
      expect(channel).toHaveProperty('member_count');
    });

    it('debe incluir informacion de ultima actividad cuando esta disponible', async () => {
      mockClient.users.conversations.mockResolvedValue({
        ok: true,
        channels: [mockPublicChannel],
      });

      const result = await useCase.execute({});

      const channel = result.channels[0];
      expect(channel).toHaveProperty('last_activity');
      expect(channel.last_activity).toHaveProperty('timestamp');
      expect(channel.last_activity).toHaveProperty('preview');
    });

    it('debe filtrar para excluir canales archivados', async () => {
      mockClient.users.conversations.mockResolvedValue({
        ok: true,
        channels: [mockPublicChannel, mockArchivedChannel],
      });

      const result = await useCase.execute({
        excludeArchived: true,
      });

      expect(result.channels).toHaveLength(1);
      expect(result.channels[0].is_archived).toBe(false);
    });

    it('debe incluir canales archivados cuando no se excluyen explicitamente', async () => {
      mockClient.users.conversations.mockResolvedValue({
        ok: true,
        channels: [mockPublicChannel, mockArchivedChannel],
      });

      const result = await useCase.execute({});

      expect(result.channels).toHaveLength(2);
      const archivedChannel = result.channels.find((c: any) => c.is_archived);
      expect(archivedChannel).toBeDefined();
    });

    it('debe manejar paginacion de canales', async () => {
      mockClient.users.conversations
        .mockResolvedValueOnce({
          ok: true,
          channels: mockChannelsList.slice(0, 3),
          response_metadata: { next_cursor: 'cursor1' },
        })
        .mockResolvedValueOnce({
          ok: true,
          channels: mockChannelsList.slice(3),
          response_metadata: { next_cursor: '' },
        });

      const result = await useCase.execute({});

      expect(mockClient.users.conversations).toHaveBeenCalledTimes(2);
      expect(result.total).toBe(mockChannelsList.length);
    });

    it('debe incluir DMs y multiparty DMs', async () => {
      mockClient.users.conversations.mockResolvedValue({
        ok: true,
        channels: [mockPublicChannel, mockDirectMessage],
      });

      const result = await useCase.execute({});

      const dmChannel = result.channels.find((c: any) => c.type === 'im');
      expect(dmChannel).toBeDefined();
    });

    it('debe diferenciar tipos de canales correctamente', async () => {
      mockClient.users.conversations.mockResolvedValue({
        ok: true,
        channels: [mockPublicChannel, mockPrivateChannel, mockDirectMessage],
      });

      const result = await useCase.execute({});

      const types = result.channels.map((c: any) => c.type);
      expect(types).toContain('channel');
      expect(types).toContain('group');
      expect(types).toContain('im');
    });

    it('debe incluir informacion de proposito y topico cuando existe', async () => {
      mockClient.users.conversations.mockResolvedValue({
        ok: true,
        channels: [mockPublicChannel],
      });

      const result = await useCase.execute({});

      const channel = result.channels[0];
      expect(channel).toHaveProperty('topic');
      expect(channel).toHaveProperty('purpose');
    });

    it('debe manejar lista vacia de canales', async () => {
      mockClient.users.conversations.mockResolvedValue({
        ok: true,
        channels: [],
      });

      const result = await useCase.execute({});

      expect(result.channels).toHaveLength(0);
      expect(result.total).toBe(0);
    });

    it('debe lanzar error cuando no hay token configurado', async () => {
      const useCaseWithoutToken = new ListSlackChannels('');

      await expect(useCaseWithoutToken.execute({})).rejects.toThrow('token');
    });

    it('debe lanzar error cuando la API retorna error', async () => {
      mockClient.users.conversations.mockResolvedValue({
        ok: false,
        error: 'missing_scope',
      });

      await expect(useCase.execute({})).rejects.toThrow('missing_scope');
    });

    it('debe incluir numero de miembros cuando esta disponible', async () => {
      mockClient.users.conversations.mockResolvedValue({
        ok: true,
        channels: [mockPublicChannel],
      });

      const result = await useCase.execute({});

      expect(result.channels[0].member_count).toBe(mockPublicChannel.num_members);
    });

    it('debe incluir fecha de creacion del canal', async () => {
      mockClient.users.conversations.mockResolvedValue({
        ok: true,
        channels: [mockPublicChannel],
      });

      const result = await useCase.execute({});

      expect(result.channels[0]).toHaveProperty('created_at');
      expect(typeof result.channels[0].created_at).toBe('number');
    });
  });
});
