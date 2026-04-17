import { jest, describe, it, expect, beforeEach } from '@jest/globals';
import { SlackProvider } from '../../src/infrastructure/providers/SlackProvider.js';
import { ContentSource, ContentExtractionError } from '../../src/domain/index.js';
import { createMockSlackClient, MockSlackClient } from '@tests/mocks/slack/web-client.mock.js';
import {
  mockParentMessage,
  mockThreadReplies,
  mockMessagesWithMentions,
  mockChannelId,
  mockThreadTs,
} from '@tests/fixtures/slack/message.fixture.js';
import { mockPublicChannel } from '@tests/fixtures/slack/channel.fixture.js';
import { mockAuthenticatedUser } from '@tests/fixtures/slack/user.fixture.js';

// Mock del WebClient de Slack
jest.mock('@slack/web-api', () => ({
  WebClient: jest.fn().mockImplementation(() => createMockSlackClient()),
}));

describe('SlackProvider', () => {
  let provider: SlackProvider;
  let mockClient: MockSlackClient;

  beforeEach(() => {
    mockClient = createMockSlackClient();
    provider = new SlackProvider('xoxb-test-token');
    // Reemplazar el cliente interno con nuestro mock
    (provider as any).client = mockClient;
  });

  describe('canHandle', () => {
    it('debe retornar true para URLs válidas de Slack', () => {
      const validUrls = [
        'https://company.slack.com/archives/C123456/p1234567890123456',
        'https://myworkspace.slack.com/archives/ABC123/p9876543210',
        'https://team.slack.com/archives/DEF789/p1111111111',
      ];

      validUrls.forEach(url => {
        expect(provider.canHandle(url)).toBe(true);
      });
    });

    it('debe retornar false para URLs inválidas', () => {
      const invalidUrls = [
        'https://slack.com/signin',
        'https://company.slack.com/messages/C123',
        'https://test.atlassian.net/browse/PROJ-123',
        'https://docs.google.com/document/d/abc',
      ];

      invalidUrls.forEach(url => {
        expect(provider.canHandle(url)).toBe(false);
      });
    });
  });

  describe('extract', () => {
    it('debe extraer un hilo completo desde una URL de Slack', async () => {
      const url = `https://company.slack.com/archives/${mockChannelId}/p${mockThreadTs.replace('.', '')}`;

      mockClient.conversations.info.mockResolvedValue({
        ok: true,
        channel: mockPublicChannel,
      });

      mockClient.conversations.replies.mockResolvedValue({
        ok: true,
        messages: [mockParentMessage, ...mockThreadReplies],
        has_more: false,
      });

      mockClient.users.info.mockResolvedValue({
        ok: true,
        user: mockAuthenticatedUser,
      });

      const result = await provider.extract(url);

      expect(result).toBeDefined();
      expect(result.source).toBe(ContentSource.SLACK);
      expect(result.url).toBe(url);
      expect(result.title).toContain(mockPublicChannel.name);
      expect(result.metadata).toBeDefined();
      expect(result.metadata?.channelId).toBe(mockChannelId);
      expect(result.metadata?.threadTs).toBe(mockThreadTs);
      expect(result.metadata?.messageCount).toBe(4); // 1 parent + 3 replies
    });

    it('debe manejar paginación de respuestas en hilos largos', async () => {
      const url = `https://company.slack.com/archives/${mockChannelId}/p${mockThreadTs.replace('.', '')}`;

      mockClient.conversations.info.mockResolvedValue({
        ok: true,
        channel: mockPublicChannel,
      });

      // Simular paginación - primera página
      mockClient.conversations.replies
        .mockResolvedValueOnce({
          ok: true,
          messages: [mockParentMessage, mockThreadReplies[0]],
          has_more: true,
          response_metadata: { next_cursor: 'cursor1' },
        })
        .mockResolvedValueOnce({
          ok: true,
          messages: [mockThreadReplies[1], mockThreadReplies[2]],
          has_more: false,
        });

      mockClient.users.info.mockResolvedValue({
        ok: true,
        user: mockAuthenticatedUser,
      });

      const result = await provider.extract(url);

      expect(mockClient.conversations.replies).toHaveBeenCalledTimes(2);
      expect(result.metadata?.messageCount).toBe(4);
    });

    it('debe extraer información del canal cuando no es un hilo', async () => {
      const messageTs = '1234567890.123456';
      const url = `https://company.slack.com/archives/${mockChannelId}/p${messageTs.replace('.', '')}`;

      mockClient.conversations.info.mockResolvedValue({
        ok: true,
        channel: mockPublicChannel,
      });

      mockClient.conversations.history.mockResolvedValue({
        ok: true,
        messages: [
          {
            type: 'message',
            user: mockAuthenticatedUser.id,
            text: 'Mensaje individual',
            ts: messageTs,
          },
        ],
        has_more: false,
      });

      mockClient.users.info.mockResolvedValue({
        ok: true,
        user: mockAuthenticatedUser,
      });

      const result = await provider.extract(url);

      expect(result).toBeDefined();
      expect(result.metadata?.isThread).toBe(false);
    });

    it('debe lanzar ContentExtractionError cuando el canal no existe', async () => {
      const url = `https://company.slack.com/archives/INVALID/p1234567890123456`;

      mockClient.conversations.info.mockResolvedValue({
        ok: false,
        error: 'channel_not_found',
      });

      await expect(provider.extract(url)).rejects.toThrow(ContentExtractionError);
      await expect(provider.extract(url)).rejects.toThrow('channel_not_found');
    });

    it('debe lanzar ContentExtractionError cuando no hay permisos', async () => {
      const url = `https://company.slack.com/archives/${mockChannelId}/p1234567890123456`;

      mockClient.conversations.info.mockResolvedValue({
        ok: false,
        error: 'missing_scope',
      });

      await expect(provider.extract(url)).rejects.toThrow(ContentExtractionError);
    });

    it('debe lanzar ContentExtractionError cuando el mensaje no se encuentra', async () => {
      const url = `https://company.slack.com/archives/${mockChannelId}/p9999999999999999`;

      mockClient.conversations.info.mockResolvedValue({
        ok: true,
        channel: mockPublicChannel,
      });

      mockClient.conversations.replies.mockResolvedValue({
        ok: true,
        messages: [],
      });

      mockClient.conversations.history.mockResolvedValue({
        ok: true,
        messages: [],
      });

      await expect(provider.extract(url)).rejects.toThrow(ContentExtractionError);
      await expect(provider.extract(url)).rejects.toThrow('not found');
    });

    it('debe retornar JSON estructurado en el contenido', async () => {
      const url = `https://company.slack.com/archives/${mockChannelId}/p${mockThreadTs.replace('.', '')}`;

      mockClient.conversations.info.mockResolvedValue({
        ok: true,
        channel: mockPublicChannel,
      });

      mockClient.conversations.replies.mockResolvedValue({
        ok: true,
        messages: [mockParentMessage, ...mockThreadReplies],
        has_more: false,
      });

      mockClient.users.info.mockResolvedValue({
        ok: true,
        user: mockAuthenticatedUser,
      });

      const result = await provider.extract(url);

      // Verificar que el contenido es JSON válido
      expect(() => JSON.parse(result.content)).not.toThrow();

      const parsed = JSON.parse(result.content);
      expect(parsed).toHaveProperty('channel');
      expect(parsed).toHaveProperty('messages');
      expect(parsed).toHaveProperty('participants');
      expect(parsed).toHaveProperty('thread_info');
      expect(Array.isArray(parsed.messages)).toBe(true);
    });

    it('debe incluir información de reacciones en el contenido', async () => {
      const url = `https://company.slack.com/archives/${mockChannelId}/p${mockThreadTs.replace('.', '')}`;

      mockClient.conversations.info.mockResolvedValue({
        ok: true,
        channel: mockPublicChannel,
      });

      mockClient.conversations.replies.mockResolvedValue({
        ok: true,
        messages: [mockParentMessage, ...mockThreadReplies],
        has_more: false,
      });

      mockClient.users.info.mockResolvedValue({
        ok: true,
        user: mockAuthenticatedUser,
      });

      const result = await provider.extract(url);
      const parsed = JSON.parse(result.content);

      // Verificar que las reacciones están incluidas
      const messageWithReactions = parsed.messages.find((m: any) => m.reactions);
      expect(messageWithReactions).toBeDefined();
      expect(messageWithReactions.reactions).toBeInstanceOf(Array);
    });

    it('debe incluir attachments en el contenido extraído', async () => {
      const url = `https://company.slack.com/archives/${mockChannelId}/p1234567890123456`;

      mockClient.conversations.info.mockResolvedValue({
        ok: true,
        channel: mockPublicChannel,
      });

      mockClient.conversations.history.mockResolvedValue({
        ok: true,
        messages: [
          {
            type: 'message',
            user: mockAuthenticatedUser.id,
            text: 'Mensaje con attachment',
            ts: '1234567890.123456',
            attachments: [
              {
                title: 'Documento.pdf',
                text: 'Archivo adjunto',
                fallback: 'Documento.pdf',
              },
            ],
          },
        ],
      });

      mockClient.users.info.mockResolvedValue({
        ok: true,
        user: mockAuthenticatedUser,
      });

      const result = await provider.extract(url);
      const parsed = JSON.parse(result.content);

      expect(parsed.messages[0]).toHaveProperty('attachments');
      expect(parsed.messages[0].attachments).toHaveLength(1);
    });
  });

  describe('properties', () => {
    it('debe tener el nombre correcto', () => {
      expect(provider.name).toBe('slack');
    });

    it('debe tener el source correcto', () => {
      expect((provider as any).source).toBe(ContentSource.SLACK);
    });
  });
});
