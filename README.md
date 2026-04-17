# Obsidian Enricher MCP

Servidor MCP (Model Context Protocol) que actúa como puente entre Opencode y las APIs de terceros (Jira, Slack, Google Docs) para enriquecer notas de Obsidian.

## 🎯 Propósito

Extraer contenido dinámico de enlaces externos para que el LLM pueda procesarlo, resumirlo y analizarlo sin necesidad de descargar o persistir archivos innecesarios en el vault de Obsidian.

## 🏗️ Arquitectura

El proyecto sigue los principios de **Clean Architecture**:

```
src/
├── domain/              # Entidades e interfaces de negocio
│   ├── entities/        # ExternalContent
│   ├── interfaces/      # IContentProvider
│   └── errors/          # DomainErrors
├── application/         # Casos de uso
│   └── FetchExternalContext.ts
├── infrastructure/      # Adaptadores y servicios externos
│   ├── providers/       # Implementaciones de proveedores
│   └── mcp/            # Servidor MCP
└── index.ts            # Entry point
```

## 🚀 Instalación

```bash
# Clonar el repositorio
cd obsidian-enricher-mcp

# Instalar dependencias
npm install

# Copiar configuración de ejemplo
cp .env.example .env
```

## 🔧 Configuración

### Paso 1: Crear archivo .env

```bash
cp .env.example .env
```

### Paso 2: Configurar Slack

1. Ir a [Slack API Apps](https://api.slack.com/apps)
2. Click "Create New App" → "From scratch"
3. Nombrar la app y seleccionar tu workspace
4. Ir a "OAuth & Permissions"
5. En "User Token Scopes", agregar:
   - `search:read` (buscar mensajes)
   - `channels:history` (leer canales públicos)
   - `groups:history` (leer canales privados)
   - `im:history` (leer DMs)
   - `mpim:history` (leer chats de grupo)
   - `users:read` (obtener información de usuarios)
6. Click "Install to Workspace"
7. Copiar "User OAuth Token" (comienza con `xoxp-`)
8. Pegar en `.env`:
   ```env
   SLACK_TOKEN=xoxp-tu-token-aqui
   ```

**Para compartir la app con el equipo:**
El administrador de la app debe invitar a los usuarios como colaboradores:

1. Ir a [api.slack.com/apps](https://api.slack.com/apps)
2. Seleccionar la app
3. Ir a "Collaborators" en el menú lateral
4. Agregar el email de cada miembro del equipo
5. Una vez invitados, cada usuario puede ir a "OAuth & Permissions" → "Install to Workspace" para obtener su propio token

### Paso 3: Configurar Jira

1. Ir a [Atlassian API Tokens](https://id.atlassian.com/manage-profile/security/api-tokens)
2. Click "Create API token"
3. Nombrar el token y copiarlo
4. Pegar en `.env`:
   ```env
   JIRA_DOMAIN=tu-dominio.atlassian.net
   JIRA_TOKEN=tu-api-token
   JIRA_EMAIL=tu-email@ejemplo.com
   ```

### Paso 4: Google Docs (Opcional)

**Opción A: Desarrollo local (recomendado)**

```bash
gcloud auth application-default login
```

**Opción B: Service Account**

```env
GOOGLE_SERVICE_ACCOUNT_PATH=./ruta/a/service-account.json
```

### Configuración final

Tu archivo `.env` debe verse así:

```env
# Slack
SLACK_TOKEN=xoxp-xxx...

# Jira
JIRA_DOMAIN=mi-equipo.atlassian.net
JIRA_TOKEN=ATATTxxx...
JIRA_EMAIL=yo@empresa.com

# Server
LOG_LEVEL=info
```

**⚠️ IMPORTANTE**: El archivo `.env` está en `.gitignore`. Nunca lo commitees con credenciales reales.

### Para equipos de desarrollo

Cada desarrollador debe:

1. Clonar el repositorio
2. Crear su propio archivo `.env` con sus credenciales personales
3. Crear su propia app en Slack (o que el admin lo invite como colaborador a una app existente - ver paso 2 arriba)
4. Ejecutar `npm run dev` para desarrollo

**Nota**: Cada desarrollador tiene sus propias credenciales en su archivo `.env` local (ignorado por git).

### Google Docs (Opcional)

**Opción A: Desarrollo local (recomendado)**

```bash
gcloud auth application-default login
```

**Opción B: Service Account**
Agregar a `.env`:

```env
GOOGLE_SERVICE_ACCOUNT_PATH=./google-credentials.json
```

### Configuración individual (alternativa simple)

Si prefieres no usar el sistema multi-usuario, puedes usar tokens estáticos:

```env
# Slack (token estático)
SLACK_TOKEN=xoxp-tu-token

# Jira
JIRA_DOMAIN=mi-equipo.atlassian.net
JIRA_TOKEN=ATATTxxx...
JIRA_EMAIL=yo@empresa.com
```

## 📝 Scripts Disponibles

```bash
# Desarrollo con hot-reload
npm run dev

# Compilar TypeScript
npm run build

# Iniciar servidor compilado
npm start

# Tests (watch mode)
npm test

# Tests (CI)
npm run test:ci

# Linting
npm run lint
npm run lint:fix

# Formateo
npm run format

# Type checking
npm run typecheck
```

## 🧪 Testing

El proyecto está configurado con Jest para TDD:

```bash
# Ejecutar tests en watch mode
npm test

# Ejecutar tests con coverage
npm run test:ci
```

## 🔌 Herramientas MCP

### Extracción de Contenido

#### `fetch_external_context`

Extrae contenido de URLs externas (Jira, Slack, Google Docs).

**Parámetros:**

- `urls`: Array de URLs a procesar (máximo 10)
- `includeComments`: Incluir comentarios/hilos completos (default: false)
- `format`: Formato de salida - 'text', 'markdown', 'html' (default: 'markdown')
- `detailLevel`: Nivel de detalle - 'summary', 'full' (default: 'full')

### Slack

#### `search_slack_user_mentions`

Busca menciones directas (@usuario) en todos los canales.

**Parámetros:**

- `user_id`: ID de usuario (opcional, usa el autenticado por defecto)
- `time_range`: '24h', '48h', '7d', '30d' (default: '48h')
- `limit`: Máximo de resultados (default: 50)

#### `search_slack_dm_messages`

Busca mensajes en chats directos (DMs).

**Parámetros:**

- `user_id`: ID de usuario (opcional)
- `time_range`: '24h', '48h', '7d', '30d' (default: '48h')
- `limit`: Máximo de mensajes por chat (default: 20)
- `include_mpim`: Incluir chats de grupo (default: true)

#### `search_slack_group_mentions`

Busca menciones a grupos de usuario (subteams) donde eres miembro.

**Parámetros:**

- `user_id`: ID de usuario (opcional)
- `time_range`: '24h', '48h', '7d', '30d' (default: '48h')
- `limit`: Máximo de resultados (default: 50)

#### `search_slack_channel_mentions`

Busca tus menciones en canales específicos.

**Parámetros:**

- `channels`: Array de IDs de canales (obligatorio)
- `user_id`: ID de usuario (opcional)
- `time_range`: '24h', '48h', '7d', '30d' (default: '48h')
- `limit`: Máximo de resultados (default: 50)

#### `search_slack_channel_announcements`

Busca anuncios generales (@channel, @here, @everyone).

**Parámetros:**

- `channels`: Filtrar por canales específicos (opcional)
- `time_range`: '24h', '48h', '7d', '30d' (default: '48h')
- `limit`: Máximo de resultados (default: 50)

#### `list_slack_channels`

Lista canales públicos y privados donde tienes acceso.

**Parámetros:**

- `types`: Tipos de canales (default: 'public_channel,private_channel')
- `limit`: Máximo de resultados (default: 100)

### Jira

#### `get_jira_sprints`

Obtiene la lista de sprints de un board.

**Parámetros:**

- `board_id`: ID del board (obligatorio)
- `state`: 'active', 'future', 'closed', 'all' (default: 'active')
- `limit`: Máximo de resultados (default: 50)
- `offset`: Offset para paginación (default: 0)

#### `get_jira_sprint_issues`

Obtiene todas las historias/issues de un sprint.

**Parámetros:**

- `sprint_id`: ID del sprint (obligatorio)
- `limit`: Máximo de resultados (default: 50)
- `offset`: Offset para paginación (default: 0)

#### `get_jira_issue_details`

Obtiene detalles completos de un issue incluyendo comentarios.

**Parámetros:**

- `issue_key`: Key del issue, ej: "PROJ-123" (obligatorio)
- `include_comments`: Incluir comentarios (default: true)
- `include_linked_issues`: Incluir issues relacionadas (default: true)

#### `get_jira_active_sprint`

Obtiene el sprint activo de un proyecto.

**Parámetros:**

- `project_key`: Key del proyecto, ej: "PROJ" (obligatorio)

**Ejemplo:**

```
@obsidian-enricher get_jira_active_sprint project_key="T12"
```

## 📦 Proveedores Soportados

| Proveedor   | Estado   | Patrón URL                               | Capacidades                  |
| ----------- | -------- | ---------------------------------------- | ---------------------------- |
| Jira        | ✅ Listo | `https://*.atlassian.net/browse/KEY-123` | Sprints, issues, comentarios |
| Slack       | ✅ Listo | `https://*.slack.com/archives/C*/p*`     | Mensajes, menciones, hilos   |
| Google Docs | ✅ Listo | `https://docs.google.com/document/d/*`   | Extracción de documentos     |

## 🛠️ Troubleshooting

### Error: "SLACK_TOKEN no configurado"

- Verifica que el archivo `.env` existe
- Confirma que `SLACK_TOKEN` tiene el valor correcto (debe comenzar con `xoxp-`)
- Reinicia el servidor MCP después de editar `.env`

### Error: "channel_not_found" en Slack

- El token no tiene permisos para ese canal
- Verifica que los scopes `channels:history` y `groups:history` estén configurados
- Para canales privados, el bot debe ser miembro del canal

### Error de autenticación en Jira

- Verifica que `JIRA_EMAIL` coincida con la cuenta que creó el token
- Regenera el API token si ha expirado
- Para OAuth 2.0, ejecuta el script de refresh token si el access token expiró

### Google Docs no funciona

- Para desarrollo local: asegúrate de haber ejecutado `gcloud auth application-default login`
- Para service account: verifica que el archivo JSON existe en la ruta configurada
- Confirma que las APIs de Google Docs y Drive están habilitadas en tu proyecto

## 📁 Estructura del Proyecto

```
obsidian-enricher-mcp/
├── src/
│   ├── domain/              # Entidades e interfaces
│   ├── application/         # Casos de uso
│   ├── infrastructure/      # Proveedores y servidor MCP
│   └── index.ts            # Entry point
├── scripts/
│   ├── templates/          # Plantillas de utilidad
│   └── README.md           # Guía de scripts
├── tests/                  # Tests unitarios
├── .env.example            # Template de configuración
├── .env                    # Tu configuración (ignorado por git)
└── README.md               # Esta guía
```

## 📄 Licencia

MIT
