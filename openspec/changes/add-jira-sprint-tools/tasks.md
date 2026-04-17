## 1. Setup y Dependencias

- [x] 1.1 Instalar dependencias: `npm install axios lru-cache` y tipos `@types/lru-cache`
- [x] 1.2 Crear directorio `src/infrastructure/jira/`
- [x] 1.3 Crear directorio `src/infrastructure/cache/`
- [x] 1.4 Actualizar `package.json` si es necesario

## 2. Infraestructura - Cache

- [x] 2.1 Crear `src/infrastructure/cache/CacheManager.ts`
  - Implementar LRU cache con límite de 1000 entries
  - Métodos: `get(key)`, `set(key, value, ttlSeconds)`
  - Generar keys con formato: `jira:{resource}:{id}`
- [x] 2.2 Crear tests `tests/unit/cache/CacheManager.test.ts`
  - Test básico de get/set
  - Test de TTL expiration
  - Test de LRU eviction

## 3. Infraestructura - Jira API Client

- [x] 3.1 Crear `src/infrastructure/jira/JiraApiClient.ts`
  - Constructor con domain, email, token
  - Configurar axios con baseURL y auth Basic
  - Método `getBoardSprints(boardId, state)` → llama a Agile API
  - Método `getSprintIssues(sprintId, startAt, maxResults)` → llama a Agile API
  - Método `getIssue(issueKey)` → llama a Core API con expand
  - Método `getIssueComments(issueKey)` → llama a Core API
  - Manejo de errores con mensajes amigables
- [x] 3.2 Crear tipos/interfaces para respuestas Jira
  - `JiraSprint`, `JiraIssue`, `JiraComment`, `IssueLink`
- [x] 3.3 Crear tests `tests/unit/jira/JiraApiClient.test.ts`
  - Mock de axios
  - Test de cada método
  - Test de manejo de errores (503, 429, 404)

## 4. Capa de Aplicación - Use Cases

- [x] 4.1 Crear `src/application/GetJiraSprints.ts`
  - Input: boardId, state, limit, offset
  - Usa CacheManager para cachear sprints (TTL 600s)
  - Usa JiraApiClient para fetch
  - Output: lista de sprints + metadata de paginación
- [x] 4.2 Crear `src/application/GetJiraSprintIssues.ts`
  - Input: sprintId, limit, offset
  - Usa CacheManager para issues (TTL 300s)
  - Manejo de paginación con startAt/maxResults
  - Output: lista de issues básicos + metadata
- [x] 4.3 Crear `src/application/GetJiraIssueDetails.ts`
  - Input: issueKey, includeComments, includeLinkedIssues
  - Usa CacheManager: issues (300s), comments (120s), linked (300s)
  - Si includeLinkedIssues, limitar a 10 + mensaje "Y X más..."
  - Output: estructura anidada completa
- [x] 4.4 Crear `src/application/GetJiraActiveSprint.ts` (EXTRA)
  - Input: projectKey (ej: TXM, T12)
  - Automatiza flujo: proyecto → boards → sprint activo
  - Útil para X-Men (TXM) y Umbrella (T12)
- [x] 4.5 Actualizar `src/application/index.ts` para exportar nuevos use cases
- [x] 4.5 Crear tests para cada use case
  - Mock de JiraApiClient y CacheManager
  - Test de lógica de negocio
  - Test de cache hits/misses

## 5. Capa de Presentación - MCP Tools

- [x] 5.1 Modificar `src/infrastructure/mcp/McpServer.ts`
  - Importar nuevos use cases
  - Agregar tool `get_jira_sprints` con schema Zod
  - Agregar tool `get_jira_sprint_issues` con schema Zod
  - Agregar tool `get_jira_issue_details` con schema Zod
  - Agregar tool `get_jira_active_sprint` con schema Zod (EXTRA)
  - Validar que JIRA_DOMAIN, JIRA_TOKEN, JIRA_EMAIL estén configurados
- [x] 5.2 Definir schemas Zod para cada tool
  - get_jira_sprints: board_id (number), state (enum), limit (optional), offset (optional)
  - get_jira_sprint_issues: sprint_id (number), limit (optional), offset (optional)
  - get_jira_issue_details: issue_key (string), include_comments (bool), include_linked_issues (bool)
  - get_jira_active_sprint: project_key (string)

## 6. Testing de Integración

- [x] 6.1 Crear tests de integración para tools MCP
  - Test end-to-end con mocks
  - Verificar formato de respuesta JSON
  - Verificar manejo de errores
- [x] 6.2 Crear fixtures de test
  - Ejemplos de respuestas Jira API
  - Casos edge (sprint vacío, issue no encontrado, etc.)

## 7. Documentación y Configuración

- [x] 7.1 Actualizar `.env.example` si agregamos nuevas variables (probablemente no necesario)
- [x] 7.2 Crear ejemplo de uso en README o docs
- [x] 7.3 Verificar que todos los tests pasen: `npm run test:ci`
- [x] 7.4 Verificar lint: `npm run lint`
- [x] 7.5 Verificar types: `npm run typecheck`

## 8. Validación Final

- [x] 8.1 Build exitoso: `npm run build`
- [ ] 8.2 Probar flujo manual:
  - Llamar get_jira_sprints con board real
  - Llamar get_jira_sprint_issues con sprint ID
  - Llamar get_jira_issue_details con issue key
  - Verificar navegación entre issues relacionadas
- [ ] 8.3 Verificar caché funciona (segunda llamada más rápida)
- [ ] 8.4 Verificar mensajes de error amigables
