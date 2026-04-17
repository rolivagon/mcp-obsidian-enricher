import { jest } from '@jest/globals';

// Mock global de Slack API para evitar llamadas reales durante la instanciación
jest.mock('@slack/web-api', () => ({
  WebClient: jest.fn().mockImplementation(() => ({
    auth: { test: jest.fn().mockResolvedValue({ ok: true }) }
  }))
}));

import { describe, it, expect, beforeEach } from '@jest/globals';
import { createMcpServer } from '../../../src/infrastructure/mcp/McpServer.js';
import { SearchSlackUserMentions } from '../../../src/application/SearchSlackUserMentions.js';
import { SearchSlackDmMessages } from '../../../src/application/SearchSlackDmMessages.js';

describe('Slack Tools MCP Integration', () => {
  let server: any;

  beforeEach(() => {
    server = createMcpServer({ slackToken: 'xoxb-test' });
    
    // Usamos spyOn en los prototipos para interceptar las llamadas sin romper ESM
    jest.spyOn(SearchSlackUserMentions.prototype, 'execute').mockResolvedValue({
      user_id: 'U123',
      time_range: '24h',
      search_timestamp: new Date().toISOString(),
      total: 5,
      matches: []
    } as any);

    jest.spyOn(SearchSlackDmMessages.prototype, 'execute').mockResolvedValue({
      user_id: 'U123',
      time_range: '24h',
      search_timestamp: new Date().toISOString(),
      total: 1,
      dm_count: 1,
      matches: [{ text: 'DM test' }]
    } as any);
  });

  describe('Tool Registration', () => {
    it('debe registrar todas las herramientas de Slack', async () => {
      const registeredTools = (server as any)._registeredTools;
      const toolNames = Object.keys(registeredTools);

      expect(toolNames).toContain('search_slack_user_mentions');
      expect(toolNames).toContain('search_slack_dm_messages');
      expect(toolNames).toContain('search_slack_group_mentions');
      expect(toolNames).toContain('search_slack_channel_mentions');
      expect(toolNames).toContain('search_slack_channel_announcements');
      expect(toolNames).toContain('list_slack_channels');
    });
  });

  describe('Ejecución de herramientas', () => {
    it('search_slack_user_mentions debe llamar al caso de uso correspondiente', async () => {
      const tool = (server as any)._registeredTools['search_slack_user_mentions'];
      const result = await tool.handler({ time_range: '24h' });

      expect(SearchSlackUserMentions.prototype.execute).toHaveBeenCalled();
      const parsed = JSON.parse(result.content[0].text);
      expect(parsed.total).toBe(5);
    });

    it('search_slack_dm_messages debe llamar al caso de uso correspondiente', async () => {
      const tool = (server as any)._registeredTools['search_slack_dm_messages'];
      const result = await tool.handler({ time_range: '24h' });

      expect(SearchSlackDmMessages.prototype.execute).toHaveBeenCalled();
      const parsed = JSON.parse(result.content[0].text);
      expect(parsed.matches[0].text).toBe('DM test');
    });
  });
});
