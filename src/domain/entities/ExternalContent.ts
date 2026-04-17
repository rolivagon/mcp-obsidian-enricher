/**
 * Tipos de fuentes de contenido externo soportadas
 */
export enum ContentSource {
  JIRA = 'jira',
  SLACK = 'slack',
  GOOGLE_DOCS = 'google_docs',
  UNKNOWN = 'unknown',
}

/**
 * Representa el contenido extraído de una fuente externa
 */
export interface ExternalContent {
  /** Identificador único del contenido */
  id: string;
  /** Fuente de origen (Jira, Slack, Google Docs) */
  source: ContentSource;
  /** URL original del recurso */
  url: string;
  /** Título del contenido */
  title: string;
  /** Contenido en texto plano o markdown */
  content: string;
  /** Autor del contenido (si aplica) */
  author?: string;
  /** Fecha de creación */
  createdAt?: Date;
  /** Fecha de última actualización */
  updatedAt?: Date;
  /** Metadatos adicionales específicos de la fuente */
  metadata?: Record<string, unknown>;
}

/**
 * Opciones para la extracción de contenido
 */
export interface ContentExtractionOptions {
  /** Incluir comentarios/hilos completos */
  includeComments?: boolean;
  /** Formato de salida preferido */
  format?: 'text' | 'markdown' | 'html';
  /** Nivel de detalle */
  detailLevel?: 'summary' | 'full';
}
