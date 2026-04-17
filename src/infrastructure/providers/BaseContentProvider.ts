import {
  IContentProvider,
  ExternalContent,
  ContentExtractionOptions,
  ContentSource,
} from '../../domain/index.js';

/**
 * Adaptador base para proveedores de contenido
 * Proporciona funcionalidad común para todos los adaptadores
 */
export abstract class BaseContentProvider implements IContentProvider {
  abstract readonly name: string;
  abstract readonly source: ContentSource;

  abstract canHandle(url: string): boolean;
  abstract extract(
    url: string,
    options?: ContentExtractionOptions
  ): Promise<ExternalContent>;

  /**
   * Extrae el ID del recurso de una URL
   * Método utilitario para las subclases
   */
  protected abstract extractIdFromUrl(url: string): string | null;

  /**
   * Crea un objeto ExternalContent con valores por defecto
   */
  protected createContent(
    id: string,
    url: string,
    title: string,
    content: string,
    metadata?: Record<string, unknown>
  ): ExternalContent {
    return {
      id,
      source: this.source,
      url,
      title,
      content,
      metadata,
    };
  }
}
