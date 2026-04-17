import { BaseContentProvider } from './BaseContentProvider.js';
import {
  ExternalContent,
  ContentExtractionOptions,
  ContentSource,
  ContentExtractionError,
} from '../../domain/index.js';

/**
 * Proveedor de contenido para Jira
 * Extrae información de issues de Jira
 */
export class JiraProvider extends BaseContentProvider {
  readonly name = 'jira';
  readonly source = ContentSource.JIRA;

  private readonly domainPattern: RegExp;

  constructor(private readonly jiraDomain: string) {
    super();
    // Patrón para URLs de Jira: https://domain.atlassian.net/browse/KEY-123
    const escapedDomain = this.jiraDomain.replace(/\./g, '\\.');
    this.domainPattern = new RegExp(
      `^https?://${escapedDomain}/browse/[A-Z]+-\\d+`,
      'i'
    );
  }

  canHandle(url: string): boolean {
    return this.domainPattern.test(url);
  }

  async extract(
    url: string,
    _options?: ContentExtractionOptions
  ): Promise<ExternalContent> {
    // TODO: Implementar integración real con API de Jira
    throw new ContentExtractionError(
      url,
      'Jira provider not yet implemented'
    );
  }

  protected extractIdFromUrl(url: string): string | null {
    const match = url.match(/\/browse\/([A-Z]+-\d+)$/i);
    return match?.[1] ?? null;
  }
}
