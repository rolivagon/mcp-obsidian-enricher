## ADDED Requirements

### Requirement: List sprints by board ID

The system SHALL provide a tool to list sprints from a Jira board by its ID, with optional filtering by state and pagination support.

#### Scenario: Get active sprints from board

- **WHEN** user requests sprints from board ID 42 with state "active"
- **THEN** system returns list of active sprints for that board including ID, name, state, goal, start/end dates

#### Scenario: Get all sprints with pagination

- **WHEN** user requests sprints from board ID 42 with state "all" and limit 10
- **THEN** system returns up to 10 sprints across all states with pagination metadata

#### Scenario: Get future sprints

- **WHEN** user requests sprints from board ID 42 with state "future"
- **THEN** system returns only planned future sprints

#### Scenario: Get closed sprints

- **WHEN** user requests sprints from board ID 42 with state "closed"
- **THEN** system returns completed sprints ordered by end date (most recent first)

### Requirement: Cache sprint data

The system SHALL cache sprint list data to reduce API calls to Jira.

#### Scenario: Cached sprint list returned

- **WHEN** user requests sprints from board ID 42 within 10 minutes of a previous request
- **THEN** system returns cached data without calling Jira API

#### Scenario: Cache invalidated after TTL

- **WHEN** user requests sprints from board ID 42 after cache TTL (10 minutes) has expired
- **THEN** system fetches fresh data from Jira API and updates cache

### Requirement: Handle Jira API errors gracefully

The system SHALL handle Jira API unavailability with user-friendly error messages.

#### Scenario: Jira API unavailable

- **WHEN** user requests sprints but Jira API is down or rate-limited
- **THEN** system returns message "Jira no disponible, intenta en X minutos" with retry guidance

### Requirement: Support pagination parameters

The system SHALL support limit and offset parameters for paginating large sprint lists.

#### Scenario: Paginated request with offset

- **WHEN** user requests sprints with limit 10 and offset 20
- **THEN** system returns sprints 21-30 from the total list with pagination metadata
