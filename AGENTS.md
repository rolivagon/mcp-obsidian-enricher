# AGENTS.md - Agent Coding Guidelines

This file provides guidelines for AI agents working on the Obsidian Enricher MCP codebase.

## Project Overview

- **Type**: TypeScript/Node.js MCP Server (Model Context Protocol)
- **Purpose**: Bridge between Opencode and third-party APIs (Jira, Slack, Google Docs)
- **Architecture**: Clean Architecture (Domain/Application/Infrastructure layers)
- **Module System**: ESM (ES Modules) with `.js` extensions in imports
- **Language**: Spanish for comments/documentation, English for code

## Build/Test/Lint Commands

```bash
# Development with hot-reload
npm run dev

# Build TypeScript to dist/
npm run build

# Run all tests (watch mode)
npm test

# Run tests once (CI mode) with coverage
npm run test:ci

# Run a single test file
NODE_OPTIONS='--experimental-vm-modules' npx jest tests/unit/SlackProvider.test.ts

# Run tests matching a pattern
NODE_OPTIONS='--experimental-vm-modules' npx jest --testNamePattern="canHandle"

# Type checking (no emit)
npm run typecheck

# Linting
npm run lint
npm run lint:fix

# Formatting
npm run format

# Start compiled server
npm start
```

## Code Style Guidelines

### TypeScript Configuration

- Target: ES2022, Module: NodeNext
- Strict mode enabled
- Path aliases: `@domain/*`, `@application/*`, `@infrastructure/*`, `@shared/*`, `@tests/*`
- All imports must use `.js` extension (ESM requirement)

### Formatting (Prettier)

- Semi-colons: required
- Single quotes
- Trailing commas: ES5 compatible
- Print width: 100
- Tab width: 2 (spaces)
- Arrow function parentheses: avoid when possible

### Naming Conventions

- **Files**: PascalCase for classes (e.g., `SlackProvider.ts`), camelCase for utilities
- **Classes/Interfaces**: PascalCase (e.g., `BaseContentProvider`, `IContentProvider`)
- **Methods/Variables**: camelCase
- **Constants**: UPPER_SNAKE_CASE for true constants, camelCase for others
- **Private methods**: camelCase with `private` modifier (no underscore prefix)
- **Protected methods**: camelCase with `protected` modifier

### Import Order

1. External dependencies (e.g., `@slack/web-api`, `express`)
2. Domain layer imports (`@domain/*`)
3. Application layer imports (`@application/*`)
4. Infrastructure layer imports (`@infrastructure/*`)
5. Shared utilities (`@shared/*`)
6. Test mocks/fixtures (`@tests/*`)

### Error Handling

- Use custom domain errors from `src/domain/errors/DomainErrors.ts`:
  - `DomainError` - Base error class
  - `ContentExtractionError` - For extraction failures
  - `ProviderNotFoundError` - When no provider handles a URL
  - `ConfigurationError` - For config issues
- Always wrap external API errors in domain errors
- Include descriptive error messages in Spanish

### Testing Guidelines

- Test files: `*.test.ts` or `*.spec.ts` in `tests/` folder
- Use Jest with `ts-jest` preset for ESM
- Mock external dependencies (Slack WebClient, Jira API, etc.)
- Use fixtures in `tests/fixtures/` for test data
- Test descriptions in Spanish
- Coverage threshold: 80% for branches, functions, lines, statements
- Clear mocks and restore mocks in `beforeEach`

### Code Patterns

#### Abstract Classes

```typescript
export abstract class BaseContentProvider implements IContentProvider {
  abstract readonly name: string;
  abstract readonly source: ContentSource;

  abstract canHandle(url: string): boolean;
  abstract extract(url: string, options?: ContentExtractionOptions): Promise<ExternalContent>;

  protected abstract extractIdFromUrl(url: string): string | null;

  protected createContent(/* ... */): ExternalContent {
    // implementation
  }
}
```

#### Provider Pattern

- Extend `BaseContentProvider`
- Implement `canHandle()` with URL pattern matching
- Implement `extract()` with error handling
- Use `createContent()` helper for consistent return format

### Documentation

- JSDoc comments for public APIs and complex logic
- Spanish language for comments and documentation
- English for all identifiers (variables, functions, classes)

### Environment Variables

Required variables (see `.env.example`):

- `JIRA_DOMAIN`, `JIRA_TOKEN`, `JIRA_EMAIL`
- `SLACK_TOKEN`
- `GOOGLE_SERVICE_ACCOUNT_PATH` (optional)
- `LOG_LEVEL` (optional, default: info)

### Project Structure

```
src/
├── domain/          # Entities, interfaces, errors
│   ├── entities/
│   ├── errors/
│   └── interfaces/
├── application/     # Use cases (SearchSlack*, FetchExternalContext)
├── infrastructure/  # External adapters
│   ├── providers/   # Jira, Slack, Google providers
│   └── mcp/        # MCP server setup
└── shared/         # Utilities
tests/
├── unit/           # Unit tests mirroring src structure
├── fixtures/       # Test data
└── mocks/          # Mock implementations
```
