## ADDED Requirements

### Requirement: Get sprint issues with pagination

The system SHALL provide a tool to retrieve all issues from a specific sprint with support for large result sets.

#### Scenario: Get issues from active sprint

- **WHEN** user requests issues from sprint ID 123
- **THEN** system returns list of issues with basic fields (key, summary, status, assignee)

#### Scenario: Paginated issue list

- **WHEN** user requests issues from sprint ID 123 with limit 50 and offset 100
- **THEN** system returns issues 101-150 with pagination metadata (total, hasMore)

#### Scenario: Empty sprint

- **WHEN** user requests issues from sprint ID 123 that has no issues
- **THEN** system returns empty list with total: 0

### Requirement: Get detailed issue information

The system SHALL provide a tool to retrieve complete details of a specific issue including all available fields.

#### Scenario: Get issue with full details

- **WHEN** user requests details for issue key "T12-2850"
- **THEN** system returns complete issue data: key, summary, description (ADF format), status, assignee, priority, story points, labels, components, fix versions, custom fields, created/updated dates

#### Scenario: Include comments in issue details

- **WHEN** user requests issue details with include_comments=true
- **THEN** system returns issue data plus all comments with author, text, and timestamp

#### Scenario: Include linked issues

- **WHEN** user requests issue details with include_linked_issues=true
- **THEN** system returns issue data plus related issues (up to 10) with link type, direction, and basic info (key, summary, status)

#### Scenario: Issue not found

- **WHEN** user requests details for non-existent issue key "T12-9999"
- **THEN** system returns error "Issue T12-9999 no encontrado"

### Requirement: Limit linked issues

The system SHALL limit the number of linked issues returned to prevent excessive data.

#### Scenario: Issue with many relationships

- **WHEN** user requests issue details for an issue with 15 linked issues
- **THEN** system returns first 10 linked issues with message "Y 5 más..."

### Requirement: Cache issue data

The system SHALL cache issue details to reduce API calls and improve response time.

#### Scenario: Cached issue details returned

- **WHEN** user requests issue details for "T12-2850" within 5 minutes of previous request
- **THEN** system returns cached data without calling Jira API

#### Scenario: Cached comments returned

- **WHEN** user requests issue comments for "T12-2850" within 2 minutes of previous request
- **THEN** system returns cached comments without calling Jira API

#### Scenario: Cache invalidated for linked issues

- **WHEN** user requests issue with linked issues and cache has expired
- **THEN** system fetches fresh data including all linked issues from Jira API

### Requirement: Handle Jira API errors for issues

The system SHALL handle Jira API errors when fetching issue details gracefully.

#### Scenario: Jira unavailable during issue fetch

- **WHEN** user requests issue details but Jira API returns 503
- **THEN** system returns message "Jira no disponible, intenta en 5 minutos"

#### Scenario: Rate limit hit

- **WHEN** user requests issue details but Jira API returns 429
- **THEN** system returns message "Límite de peticiones alcanzado, intenta en X segundos"

### Requirement: Support structured output for LLM consumption

The system SHALL return issue data in a nested JSON structure optimized for LLM consumption.

#### Scenario: Issue data structure

- **WHEN** user requests any issue data
- **THEN** system returns properly nested JSON with consistent field names and types suitable for LLM parsing
