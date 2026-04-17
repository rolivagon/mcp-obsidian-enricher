import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import {
  FetchExternalContext,
  SearchSlackUserMentions,
  SearchSlackDmMessages,
  SearchSlackGroupMentions,
  SearchSlackChannelMentions,
  SearchSlackChannelAnnouncements,
  ListSlackChannels,
  GetJiraSprints,
  GetJiraSprintIssues,
  GetJiraIssueDetails,
  GetJiraActiveSprint,
} from '../../application/index.js';
import {
  ContentProviderFactory,
  JiraProvider,
  SlackProvider,
  GoogleDocsProvider,
} from '../providers/index.js';
import { JiraApiClient } from '../jira/JiraApiClient.js';
import { JiraOAuthClient } from '../jira/JiraOAuthClient.js';
import { CacheManager } from '../cache/CacheManager.js';

/**
 * Configuración del servidor MCP
 */
export interface McpServerConfig {
  jiraDomain?: string;
  jiraToken?: string;
  jiraClientId?: string;
  jiraClientSecret?: string;
  jiraCloudId?: string;
  jiraAccessToken?: string;
  slackToken?: string;
  googleCredentialsPath?: string;
}

/**
 * Crea y configura una instancia del servidor MCP
 */
export function createMcpServer(config: McpServerConfig): McpServer {
  const server = new McpServer({
    name: 'obsidian-enricher-mcp',
    version: '1.0.0',
  });

  // Configurar factory de proveedores
  const providerFactory = new ContentProviderFactory();

  // Registrar proveedores si tienen configuración
  if (config.jiraDomain) {
    providerFactory.registerProvider(new JiraProvider(config.jiraDomain));
  }

  // Slack y Google Docs siempre se registran (usan auth en tiempo de ejecución)
  providerFactory.registerProvider(new SlackProvider());
  providerFactory.registerProvider(new GoogleDocsProvider());

  // Crear caso de uso
  const fetchExternalContext = new FetchExternalContext(providerFactory);

  // Registrar herramienta: fetch_external_context
  server.tool(
    'fetch_external_context',
    'Extrae contenido de URLs externas (Jira, Slack, Google Docs) para enriquecer notas',
    {
      urls: z
        .array(z.string().url())
        .min(1)
        .max(10)
        .describe('Lista de URLs a procesar (máximo 10)'),
      includeComments: z
        .boolean()
        .optional()
        .default(false)
        .describe('Incluir comentarios/hilos completos'),
      format: z
        .enum(['text', 'markdown', 'html'])
        .optional()
        .default('markdown')
        .describe('Formato de salida del contenido'),
      detailLevel: z
        .enum(['summary', 'full'])
        .optional()
        .default('full')
        .describe('Nivel de detalle de la extracción'),
    },
    async ({ urls, includeComments, format, detailLevel }) => {
      const result = await fetchExternalContext.execute({
        urls,
        options: {
          includeComments,
          format,
          detailLevel,
        },
      });

      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(result, null, 2),
          },
        ],
      };
    }
  );

  // Registrar herramientas de Slack
  if (config.slackToken) {
    const token = config.slackToken;

    // 1. Menciones de usuario (global)
    server.tool(
      'search_slack_user_mentions',
      'Busca menciones directas (@usuario) en todos los canales donde participa',
      {
        user_id: z.string().optional().describe('ID de usuario (opcional)'),
        time_range: z.enum(['24h', '48h', '7d', '30d']).optional().default('48h'),
        limit: z.number().optional().default(50),
      },
      async input => {
        const result = await new SearchSlackUserMentions(token).execute({
          userId: input.user_id,
          timeRange: input.time_range,
          limit: input.limit,
        });
        return { content: [{ type: 'text', text: JSON.stringify(result, null, 2) }] };
      }
    );

    // 2. Mensajes Directos (DMs)
    server.tool(
      'search_slack_dm_messages',
      'Busca mensajes recientes en los chats directos (DMs) del usuario',
      {
        user_id: z.string().optional().describe('ID de usuario (opcional)'),
        time_range: z.enum(['24h', '48h', '7d', '30d']).optional().default('48h'),
        limit: z.number().optional().default(20).describe('Límite de mensajes por chat'),
        include_mpim: z.boolean().optional().default(true).describe('Incluir chats de grupo'),
      },
      async input => {
        const result = await new SearchSlackDmMessages(token).execute({
          userId: input.user_id,
          timeRange: input.time_range,
          limit: input.limit,
          includeMpim: input.include_mpim,
          skipErrors: true,
        });
        return { content: [{ type: 'text', text: JSON.stringify(result, null, 2) }] };
      }
    );

    // 3. Menciones de Grupo
    server.tool(
      'search_slack_group_mentions',
      'Busca menciones de los grupos de Slack (subteams) donde el usuario es miembro',
      {
        user_id: z.string().optional().describe('ID de usuario (opcional)'),
        time_range: z.enum(['24h', '48h', '7d', '30d']).optional().default('48h'),
        limit: z.number().optional().default(50),
      },
      async input => {
        const result = await new SearchSlackGroupMentions(token).execute({
          userId: input.user_id,
          timeRange: input.time_range,
          limit: input.limit,
        });
        return { content: [{ type: 'text', text: JSON.stringify(result, null, 2) }] };
      }
    );

    // 4. Menciones en Canales Específicos
    server.tool(
      'search_slack_channel_mentions',
      'Busca menciones del usuario en canales específicos',
      {
        channels: z.array(z.string()).min(1).describe('Lista de IDs de canales'),
        user_id: z.string().optional().describe('ID de usuario (opcional)'),
        time_range: z.enum(['24h', '48h', '7d', '30d']).optional().default('48h'),
        limit: z.number().optional().default(50),
      },
      async input => {
        const result = await new SearchSlackChannelMentions(token).execute({
          channels: input.channels,
          userId: input.user_id,
          timeRange: input.time_range,
          limit: input.limit,
        });
        return { content: [{ type: 'text', text: JSON.stringify(result, null, 2) }] };
      }
    );

    // 5. Anuncios Generales (@channel, @here)
    server.tool(
      'search_slack_channel_announcements',
      'Busca anuncios generales (@channel, @here, @everyone) en los canales del usuario',
      {
        channels: z.array(z.string()).optional().describe('Filtrar por canales específicos'),
        time_range: z.enum(['24h', '48h', '7d', '30d']).optional().default('48h'),
        limit: z.number().optional().default(50),
      },
      async input => {
        const result = await new SearchSlackChannelAnnouncements(token).execute({
          channels: input.channels,
          timeRange: input.time_range,
          limit: input.limit,
        });
        return { content: [{ type: 'text', text: JSON.stringify(result, null, 2) }] };
      }
    );

    // 6. Listar Canales (Auxiliar)
    server.tool(
      'list_slack_channels',
      'Lista los canales públicos y privados donde el usuario tiene acceso',
      {
        types: z
          .string()
          .optional()
          .default('public_channel,private_channel')
          .describe('Tipos de canales'),
        limit: z.number().optional().default(100),
      },
      async input => {
        const result = await new ListSlackChannels(token).execute({
          types: input.types,
          limit: input.limit,
        });
        return { content: [{ type: 'text', text: JSON.stringify(result, null, 2) }] };
      }
    );
  }

  // Registrar herramientas de Jira (OAuth o Basic Auth)
  // Leer de config (para compatibilidad) o de process.env (para Opencode)
  const jiraClientId = config.jiraClientId || process.env.JIRA_CLIENT_ID;
  const jiraClientSecret = config.jiraClientSecret || process.env.JIRA_CLIENT_SECRET;
  const jiraCloudId = config.jiraCloudId || process.env.JIRA_CLOUD_ID;
  const jiraAccessToken = config.jiraAccessToken || process.env.JIRA_OAUTH_ACCESS_TOKEN;
  const jiraDomain = config.jiraDomain || process.env.JIRA_DOMAIN;
  const jiraToken = config.jiraToken || process.env.JIRA_TOKEN;

  if ((jiraClientId && jiraClientSecret && jiraCloudId) || (jiraDomain && jiraToken)) {
    const cache = new CacheManager();

    // Determinar qué cliente usar
    let jiraClient: JiraApiClient | JiraOAuthClient;

    if (jiraClientId && jiraClientSecret && jiraCloudId) {
      // Usar OAuth
      console.error('Configurando Jira con OAuth 2.0...');
      const oauthClient = new JiraOAuthClient({
        clientId: jiraClientId,
        clientSecret: jiraClientSecret,
        redirectUri: 'http://localhost:3000/callback',
        cloudId: jiraCloudId,
      });

      // Si hay un access token previamente obtenido, usarlo
      if (jiraAccessToken) {
        oauthClient.setAccessToken(jiraAccessToken);
        console.error('Usando access token existente');
      } else {
        console.error('ADVERTENCIA: No hay access token. Debes autenticar primero.');
        console.error(`URL de autorización: ${oauthClient.getAuthorizationUrl()}`);
      }

      jiraClient = oauthClient;
    } else {
      // Usar Basic Auth
      const jiraEmail = process.env.JIRA_EMAIL || '';
      if (!jiraEmail) {
        console.error(
          'Advertencia: JIRA_EMAIL no configurado. Las herramientas de Jira no estarán disponibles.'
        );
        return server;
      }
      jiraClient = new JiraApiClient(jiraDomain!, jiraEmail, jiraToken!);
    }

    // 1. Obtener sprints de un board
    server.tool(
      'get_jira_sprints',
      'Obtiene la lista de sprints de un board Jira',
      {
        board_id: z.number().describe('ID del board Jira'),
        state: z
          .enum(['active', 'future', 'closed', 'all'])
          .optional()
          .default('active')
          .describe('Estado de los sprints a obtener'),
        limit: z.number().optional().default(50).describe('Máximo número de resultados'),
        offset: z.number().optional().default(0).describe('Offset para paginación'),
      },
      async input => {
        const result = await new GetJiraSprints(jiraClient, cache).execute({
          boardId: input.board_id,
          state: input.state,
          limit: input.limit,
          offset: input.offset,
        });
        return { content: [{ type: 'text', text: JSON.stringify(result, null, 2) }] };
      }
    );

    // 2. Obtener issues de un sprint
    server.tool(
      'get_jira_sprint_issues',
      'Obtiene todas las historias/issues de un sprint específico',
      {
        sprint_id: z.number().describe('ID del sprint'),
        limit: z.number().optional().default(50).describe('Máximo número de resultados'),
        offset: z.number().optional().default(0).describe('Offset para paginación'),
      },
      async input => {
        const result = await new GetJiraSprintIssues(jiraClient, cache).execute({
          sprintId: input.sprint_id,
          limit: input.limit,
          offset: input.offset,
        });
        return { content: [{ type: 'text', text: JSON.stringify(result, null, 2) }] };
      }
    );

    // 3. Obtener detalles de un issue
    server.tool(
      'get_jira_issue_details',
      'Obtiene detalles completos de una historia/issue Jira incluyendo comentarios y relaciones',
      {
        issue_key: z.string().describe('Key del issue (ej: T12-2850)'),
        include_comments: z
          .boolean()
          .optional()
          .default(true)
          .describe('Incluir comentarios del issue'),
        include_linked_issues: z
          .boolean()
          .optional()
          .default(true)
          .describe('Incluir issues relacionadas (máximo 10)'),
      },
      async input => {
        const result = await new GetJiraIssueDetails(jiraClient, cache).execute({
          issueKey: input.issue_key,
          includeComments: input.include_comments,
          includeLinkedIssues: input.include_linked_issues,
        });
        return { content: [{ type: 'text', text: JSON.stringify(result, null, 2) }] };
      }
    );

    // 4. Obtener sprint activo de un proyecto (automatiza el flujo)
    server.tool(
      'get_jira_active_sprint',
      'Obtiene el sprint activo actual de un proyecto específico (X-Men=TXM, Umbrella=T12)',
      {
        project_key: z.string().describe('Key del proyecto (ej: TXM, T12)'),
      },
      async input => {
        const result = await new GetJiraActiveSprint(jiraClient, cache).execute({
          projectKey: input.project_key,
        });
        return { content: [{ type: 'text', text: JSON.stringify(result, null, 2) }] };
      }
    );
  }

  return server;
}

/**
 * Inicia el servidor MCP con transporte stdio
 */
export async function startMcpServer(config: McpServerConfig): Promise<void> {
  const server = createMcpServer(config);
  const transport = new StdioServerTransport();

  console.error('Obsidian Enricher MCP Server iniciando...');
  console.error('Proveedores registrados: Jira, Slack, Google Docs');
  console.error(
    'Herramientas Jira disponibles: get_jira_sprints, get_jira_sprint_issues, get_jira_issue_details, get_jira_active_sprint'
  );

  await server.connect(transport);

  console.error('Servidor listo y escuchando en stdio');
}
