## Why

El usuario necesita obtener información de sprints de Jira para sus 2 equipos, incluyendo historias activas, históricas y sus relaciones. Actualmente el JiraProvider solo tiene estructura básica sin implementación real. Se requiere capacidad de descubrir sprints por board ID, obtener historias con paginación, y navegar entre issues relacionadas.

## What Changes

- **Nuevo**: Herramienta MCP `get_jira_sprints` para listar sprints de un board (activos, futuros, cerrados)
- **Nuevo**: Herramienta MCP `get_jira_sprint_issues` para obtener historias de un sprint con paginación
- **Nuevo**: Herramienta MCP `get_jira_issue_details` para obtener detalles completos incluyendo comentarios y relaciones
- **Nuevo**: `JiraApiClient` para comunicación con APIs de Jira (Agile + Core)
- **Nuevo**: `CacheManager` con estrategia LRU para evitar rate limits
- **Nuevo**: Use cases en capa de aplicación: `GetJiraSprints`, `GetJiraSprintIssues`, `GetJiraIssueDetails`
- **Modificación**: `McpServer.ts` para registrar las 3 nuevas herramientas MCP

## Capabilities

### New Capabilities

- `jira-sprint-management`: Gestión de sprints Jira - listar sprints por board, filtrar por estado (active/future/closed), paginación
- `jira-issue-retrieval`: Obtención de historias Jira - detalles completos, comentarios, navegación de relaciones entre issues

### Modified Capabilities

- No hay capabilities existentes que requieran modificación de requisitos

## Impact

- **Nuevas dependencias**: `lru-cache` para implementar caché LRU
- **APIs externas**: Jira Software (Agile) API y Jira Core API
- **Variables de entorno**: Reutiliza JIRA_DOMAIN, JIRA_TOKEN, JIRA_EMAIL existentes
- **Performance**: Caché en memoria con TTLs configurados (Sprints 10min, Issues 5min, Comments 2min)
- **Rate limiting**: Manejo amigable de errores cuando Jira no disponible
