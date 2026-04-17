import { ExternalContent, ContentExtractionOptions } from '../entities/ExternalContent.js';

/**
 * Interfaz base para todos los proveedores de contenido
 * Implementa el patrón Strategy para diferentes fuentes (Jira, Slack, Google)
 */
export interface IContentProvider {
  /**
   * Identificador único del proveedor
   */
  readonly name: string;

  /**
   * Verifica si el proveedor puede manejar la URL dada
   * @param url URL a verificar
   * @returns true si el proveedor puede extraer contenido de esta URL
   */
  canHandle(url: string): boolean;

  /**
   * Extrae el contenido de la URL proporcionada
   * @param url URL del recurso a extraer
   * @param options Opciones de extracción
   * @returns Promise con el contenido extraído
   * @throws Error si la extracción falla
   */
  extract(url: string, options?: ContentExtractionOptions): Promise<ExternalContent>;
}

/**
 * Factory para crear proveedores de contenido según la URL
 */
export interface IContentProviderFactory {
  /**
   * Obtiene el proveedor apropiado para una URL
   * @param url URL del recurso
   * @returns Proveedor que puede manejar la URL
   * @throws Error si no hay proveedor disponible
   */
  getProviderForUrl(url: string): IContentProvider;

  /**
   * Registra un nuevo proveedor
   * @param provider Proveedor a registrar
   */
  registerProvider(provider: IContentProvider): void;

  /**
   * Lista todos los proveedores registrados
   */
  listProviders(): IContentProvider[];
}
