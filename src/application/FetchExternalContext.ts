import {
  IContentProviderFactory,
  ExternalContent,
  ContentExtractionOptions,
} from '../domain/index.js';

/**
 * Input para el caso de uso FetchExternalContext
 */
export interface FetchExternalContextInput {
  /** Lista de URLs a procesar */
  urls: string[];
  /** Opciones de extracción */
  options?: ContentExtractionOptions;
}

/**
 * Resultado del caso de uso FetchExternalContext
 */
export interface FetchExternalContextResult {
  /** Contenidos exitosamente extraídos */
  contents: ExternalContent[];
  /** Errores por URL que fallaron */
  errors: Array<{ url: string; error: string }>;
  /** Resumen del procesamiento */
  summary: {
    total: number;
    successful: number;
    failed: number;
  };
}

/**
 * Caso de uso: Extraer contexto externo de múltiples URLs
 * Coordina la extracción de contenido de diferentes fuentes
 */
export class FetchExternalContext {
  constructor(private readonly providerFactory: IContentProviderFactory) {}

  /**
   * Ejecuta la extracción de contenido para las URLs proporcionadas
   * @param input URLs y opciones de extracción
   * @returns Resultado con contenidos extraídos y errores
   */
  async execute(input: FetchExternalContextInput): Promise<FetchExternalContextResult> {
    const contents: ExternalContent[] = [];
    const errors: Array<{ url: string; error: string }> = [];

    for (const url of input.urls) {
      try {
        const provider = this.providerFactory.getProviderForUrl(url);
        const content = await provider.extract(url, input.options);
        contents.push(content);
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Error desconocido';
        errors.push({ url, error: errorMessage });
      }
    }

    return {
      contents,
      errors,
      summary: {
        total: input.urls.length,
        successful: contents.length,
        failed: errors.length,
      },
    };
  }
}
