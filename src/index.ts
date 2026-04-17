import { config } from 'dotenv';
import { startMcpServer, McpServerConfig } from './infrastructure/index.js';

// Cargar variables de entorno
config();

/**
 * Carga la configuración desde variables de entorno
 */
function loadConfig(): McpServerConfig {
  return {
    jiraDomain: process.env.JIRA_DOMAIN,
    jiraToken: process.env.JIRA_TOKEN,
    slackToken: process.env.SLACK_TOKEN,
    googleCredentialsPath: process.env.GOOGLE_CREDENTIALS_PATH,
  };
}

/**
 * Punto de entrada principal del servidor MCP
 */
async function main(): Promise<void> {
  try {
    const serverConfig = loadConfig();
    await startMcpServer(serverConfig);
  } catch (error) {
    console.error('Error fatal al iniciar el servidor:', error);
    process.exit(1);
  }
}

// Manejo de errores no capturados
process.on('uncaughtException', error => {
  console.error('Uncaught Exception:', error);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
  process.exit(1);
});

// Iniciar servidor
main();
