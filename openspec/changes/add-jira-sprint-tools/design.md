## Context

El proyecto Obsidian Enricher MCP actualmente tiene un `JiraProvider` básico que solo detecta URLs de issues pero no implementa extracción real. El usuario necesita capacidades avanzadas para gestionar sprints de Jira, específicamente:

- 2 equipos con Spaces/boards separados en Jira
- Necesidad de obtener sprints activos e históricos
- Historias con prefijo T12-XXXX
- Navegación entre historias relacionadas
- Estructura anidada optimizada para consumo por LLM

La arquitectura actual usa Clean Architecture con capas Domain/Application/Infrastructure, similar a cómo está implementado Slack.

## Goals / Non-Goals

**Goals:**

- Proveer 3 herramientas MCP para gestión de sprints e historias Jira
- Soportar paginación para manejar grandes volúmenes de datos
- Implementar caché LRU para optimizar performance y evitar rate limits
- Retornar estructuras anidadas (JSON) optimizadas para LLM
- Manejar errores de Jira con mensajes amigables
- Navegar entre issues relacionadas (hasta 10 por issue)
- Usar ADF (Atlassian Document Format) crudo para descripciones

**Non-Goals:**

- Modificar el JiraProvider existente para URLs individuales (out of scope)
- Persistencia de caché (solo memoria)
- Sincronización bidireccional con Jira (solo lectura)
- Soporte para múltiples instancias de Jira (solo una domain configurada)
- Webhooks o actualizaciones en tiempo real

## Decisions

### 1. Cliente HTTP: Axios vs Node-fetch

**Decision:** Usar `axios` (nueva dependencia)
**Rationale:**

- Más usado en el ecosistema Node.js
- Mejor manejo de errores y timeouts
- Soporte nativo para transformación de respuestas
- Interceptors para manejo de auth centralizado

**Alternatives considered:**

- Node-fetch: Nativo, pero requiere más boilerplate para manejo de errores
- Native `https` module: Demasiado verbose

### 2. Caché: In-memory LRU vs Redis/External

**Decision:** In-memory LRU simple con librería `lru-cache`
**Rationale:**

- Simplicidad - no requiere infra adicional
- Suficiente para caso de uso (servidor MCP típicamente single-instance)
- TTLs cortos (2-10 min) minimizan riesgo de datos stale
- Fácil de reemplazar luego si se necesita escalabilidad

**TTLs configurados:**

- Sprints: 10 minutos (cambian poco durante el día)
- Issues: 5 minutos (pueden cambiar frecuentemente)
- Comments: 2 minutos (cambian constantemente)

### 3. APIs Jira: Agile API + Core API

**Decision:** Usar ambas APIs
**Rationale:**

- Jira Software (Agile) API: Para sprints (`/rest/agile/1.0/...`)
- Jira Core API: Para detalles de issues (`/rest/api/2/...`)
- Autenticación compartida (Basic Auth con email + token)

**Endpoints a utilizar:**

- `GET /rest/agile/1.0/board/{boardId}/sprint`
- `GET /rest/agile/1.0/sprint/{sprintId}/issue`
- `GET /rest/api/2/issue/{issueKey}`
- `GET /rest/api/2/issue/{issueKey}/comment`

### 4. Estructura de respuesta: Plana vs Anidada

**Decision:** Estructura anidada profunda
**Rationale:**

- Optimizado para consumo por LLM (puede navegar relaciones fácilmente)
- Campos completos en lugar de resúmenes
- ADF crudo preserva toda la información de formato

**Ejemplo de estructura:**

```json
{
  "key": "T12-2850",
  "summary": "...",
  "status": { "name": "En Curso", "category": "..." },
  "assignee": { "displayName": "...", "email": "..." },
  "linkedIssues": [
    { "linkType": "blocks", "issue": { "key": "T12-2866", "status": {...} } }
  ]
}
```

### 5. Manejo de linked issues: Traer 10 máximo

**Decision:** Limitar a 10 linked issues con mensaje "Y X más..."
**Rationale:**

- Evita respuestas masivas que dificulten procesamiento
- Balance entre información útil y performance
- Usuario puede solicitar detalles de issues específicas si necesita más

### 6. Errores: Mensajes amigables vs Stack traces

**Decision:** Mensajes amigables en español
**Rationale:**

- Mejor UX para usuario final
- Oculta detalles técnicos innecesarios
- Incluye guidance de retry cuando aplica

**Mensajes:**

- "Jira no disponible, intenta en X minutos"
- "Límite de peticiones alcanzado, intenta en X segundos"
- "Issue T12-XXXX no encontrado"

### 7. Patrón de arquitectura: Consistente con Slack

**Decision:** Seguir mismo patrón que herramientas Slack existentes
**Rationale:**

- Use cases en `src/application/`
- Cliente API en `src/infrastructure/jira/`
- Registro de tools en `McpServer.ts`
- Consistencia con `BaseSlackSearch`

## Risks / Trade-offs

**[Riesgo]** Rate limiting de Jira API (10 req/s en cloud)
→ **Mitigación:** Caché agresiva + mensajes amigables + exponencial backoff implícito por TTLs

**[Riesgo]** Datos stale en caché (issue actualizado pero cache viejo)
→ **Mitigación:** TTLs cortos (2-5 min para datos volátiles), usuario puede forzar refresh esperando TTL

**[Riesgo]** ADF crudo difícil de leer para humanos
→ **Mitigación:** LLM puede parsear ADF, documentar estructura en output

**[Riesgo]** Memory leak con caché infinita
→ **Mitigación:** LRU con límite de entries (ej: 1000), viejo expulsado automáticamente

**[Riesgo]** Linked issues no incluyen todas las relaciones
→ **Mitigación:** Mensaje explícito "Y X más...", usuario puede solicitar específicas

**[Trade-off]** Caché en memoria = no compartido entre instancias
→ **Aceptado:** MCP server típicamente corre como single process

## Migration Plan

No requiere migración de datos (solo lectura de Jira). Deploy:

1. Instalar dependencia: `npm install lru-cache axios`
2. Configurar variables de entorno (ya existen en .env.example)
3. Deploy nuevo código
4. Verificar tools disponibles en MCP inspector
5. Probar flujo: get_jira_sprints → get_jira_sprint_issues → get_jira_issue_details

Rollback: Revertir código, las tools simplemente no estarán disponibles (no afecta datos).

## Open Questions

1. **Board IDs:** ¿Serán fijos los IDs de los 2 boards o pueden cambiar? (afecta si hardcodeamos o configuramos)
2. **Custom fields:** ¿Hay campos custom específicos que sean críticos? (requiere mapeo dinámico)
3. **Rate limits específicos:** ¿Cuál es el tier de Jira Cloud del usuario? (afecta estrategia de caché)
