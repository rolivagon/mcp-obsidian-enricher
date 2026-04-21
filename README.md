# Obsidian Enricher MCP

Servidor MCP (Model Context Protocol) que actúa como puente entre Opencode y las APIs de terceros (Jira, Slack, Google Docs) para enriquecer notas de Obsidian.

## 🎯 Propósito

Extraer contenido dinámico de enlaces externos para que el LLM pueda procesarlo, resumirlo y analizarlo sin necesidad de descargar o persistir archivos innecesarios en el vault de Obsidian.

## 🚀 Instalación Rápida

```bash
# Clonar el repositorio
git clone <repo-url>
cd obsidian-enricher-mcp

# Instalar dependencias
npm install

# Configurar credenciales
cp .env.example .env
# Editar .env con tus tokens (ver Configuración abajo)

# Iniciar servidor
npm run dev
```

## 🔧 Configuración

### Slack

1. Ir a [api.slack.com/apps](https://api.slack.com/apps)
2. Click "Create New App" → "From scratch"
3. Nombrar la app y seleccionar workspace
4. Ir a "OAuth & Permissions"
5. Agregar User Token Scopes:
   - `search:read`
   - `channels:history`
   - `groups:history`
   - `im:history`
   - `mpim:history`
   - `users:read`
6. Click "Install to Workspace"
7. Copiar "User OAuth Token" (comienza con `xoxp-`)
8. Pegar en `.env`:
   ```env
   SLACK_TOKEN=xoxp-tu-token-aqui
   ```

### Jira

1. Ir a [id.atlassian.com](https://id.atlassian.com/manage-profile/security/api-tokens)
2. Click "Create API token"
3. Copiar token y agregar a `.env`:
   ```env
   JIRA_DOMAIN=tu-dominio.atlassian.net
   JIRA_TOKEN=tu-api-token
   JIRA_EMAIL=tu-email@ejemplo.com
   ```

### Google Docs (Opcional)

```bash
gcloud auth application-default login
```

**⚠️ IMPORTANTE**: `.env` está en `.gitignore`. Nunca lo commitees con credenciales reales.

## 📝 Scripts

```bash
npm run dev      # Desarrollo con hot-reload
npm run build    # Compilar TypeScript
npm start        # Iniciar servidor compilado
npm test         # Tests (watch mode)
npm run typecheck # Verificar tipos
```

## 🔌 Herramientas MCP

### Slack

- `search_slack_user_mentions` - Buscar @menciones
- `search_slack_dm_messages` - Buscar en DMs
- `search_slack_group_mentions` - Buscar menciones a grupos
- `search_slack_channel_mentions` - Buscar menciones en canales
- `search_slack_channel_announcements` - Buscar @channel/@here
- `list_slack_channels` - Listar canales

### Jira

- `get_jira_sprints` - Obtener sprints de un board
- `get_jira_sprint_issues` - Obtener issues de un sprint
- `get_jira_issue_details` - Detalles de un issue
- `get_jira_active_sprint` - Sprint activo de proyecto

### Google Docs

- `fetch_external_context` - Extraer contenido de URLs

## 📄 Licencia

MIT
