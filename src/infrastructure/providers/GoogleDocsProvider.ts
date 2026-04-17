import { BaseContentProvider } from './BaseContentProvider.js';
import {
  ExternalContent,
  ContentExtractionOptions,
  ContentSource,
  ContentExtractionError,
} from '../../domain/index.js';

// Type-only import for googleapis types
import type { docs_v1 } from 'googleapis';

/**
 * Proveedor de contenido para Google Docs
 * Extrae el contenido de documentos de Google Drive/Docs
 */
export class GoogleDocsProvider extends BaseContentProvider {
  readonly name = 'google_docs';
  readonly source = ContentSource.GOOGLE_DOCS;

  // Patrón para URLs de Google Docs
  // Ejemplo: https://docs.google.com/document/d/DOCUMENT_ID/edit
  private readonly docsPattern = /^https?:\/\/docs\.google\.com\/document\/d\/([a-zA-Z0-9_-]+)/i;

  // Scopes requeridos para lectura de documentos
  // documents.readonly: Para leer el contenido de Google Docs
  // drive.readonly: Para acceder a documentos compartidos y metadatos
  private readonly SCOPES = [
    'https://www.googleapis.com/auth/documents.readonly',
    'https://www.googleapis.com/auth/drive.readonly',
  ];

  canHandle(url: string): boolean {
    return this.docsPattern.test(url);
  }

  async extract(url: string, _options?: ContentExtractionOptions): Promise<ExternalContent> {
    try {
      // Extraer el ID del documento de la URL
      const documentId = this.extractIdFromUrl(url);
      if (!documentId) {
        throw new ContentExtractionError(url, 'No se pudo extraer el ID del documento de la URL');
      }

      // Dynamic import of googleapis to avoid issues with jest
      const googleapis = await import('googleapis');
      const google = googleapis.google;

      // Intentar autenticar en este orden:
      // 1. Si hay GOOGLE_SERVICE_ACCOUNT_PATH, usar Service Account
      // 2. Si no, usar Application Default Credentials (ADC)
      let auth;
      const credentialsPath = process.env.GOOGLE_SERVICE_ACCOUNT_PATH;

      if (credentialsPath) {
        // Usar Service Account
        auth = new google.auth.GoogleAuth({
          keyFile: credentialsPath,
          scopes: this.SCOPES,
        });
      } else {
        // Usar Application Default Credentials (ADC)
        // Busca automáticamente:
        // - GOOGLE_APPLICATION_CREDENTIALS env var
        // - ~/.config/gcloud/application_default_credentials.json
        auth = new google.auth.GoogleAuth({
          scopes: this.SCOPES,
        });
      }

      // Crear cliente de Google Docs API
      const docs = google.docs({ version: 'v1', auth });

      // Obtener el documento
      const response = await docs.documents.get({ documentId });
      const document = response.data;

      // Verificar que el documento tiene contenido
      if (!document) {
        throw new ContentExtractionError(url, 'El documento no existe o está vacío');
      }

      // Extraer y formatear el contenido
      const content = this.extractContent(document);

      return {
        id: documentId,
        source: ContentSource.GOOGLE_DOCS,
        url: url,
        title: document.title || 'Untitled Document',
        content: content,
        metadata: {
          documentId: documentId,
          revisionId: document.revisionId,
          documentStyle: document.documentStyle,
        },
      };
    } catch (error) {
      // Manejar errores específicos de Google API
      if (error instanceof ContentExtractionError) {
        throw error;
      }

      // Manejar errores de la API de Google
      const googleError = error as any;
      if (googleError.code === 404) {
        throw new ContentExtractionError(url, 'Document not found');
      }
      if (googleError.code === 403) {
        throw new ContentExtractionError(url, 'Insufficient permissions to access this document');
      }

      // Error específico cuando ADC no está configurado
      if (googleError.message?.includes('Could not load the default credentials')) {
        throw new ContentExtractionError(
          url,
          'Google credentials not found. Run: gcloud auth application-default login'
        );
      }

      // Error genérico
      throw new ContentExtractionError(
        url,
        `Error accessing Google Docs API: ${googleError.message || 'Unknown error'}`
      );
    }
  }

  /**
   * Extrae el ID del documento de una URL de Google Docs
   */
  protected extractIdFromUrl(url: string): string | null {
    const match = url.match(this.docsPattern);
    return match?.[1] ?? null;
  }

  /**
   * Extrae el contenido del documento y lo convierte a markdown
   */
  private extractContent(document: docs_v1.Schema$Document): string {
    if (!document.body?.content) {
      return '';
    }

    const contentParts: string[] = [];

    for (const structuralElement of document.body.content) {
      const text = this.processStructuralElement(structuralElement);
      if (text) {
        contentParts.push(text);
      }
    }

    return contentParts.join('\n\n');
  }

  /**
   * Procesa un elemento estructural del documento
   */
  private processStructuralElement(element: docs_v1.Schema$StructuralElement): string {
    if (!element.paragraph) {
      return '';
    }

    const paragraph = element.paragraph;
    const textParts: string[] = [];

    // Procesar cada elemento del párrafo
    for (const paraElement of paragraph.elements || []) {
      const text = this.processParagraphElement(paraElement);
      if (text) {
        textParts.push(text);
      }
    }

    const fullText = textParts.join('');
    if (!fullText.trim()) {
      return '';
    }

    // Aplicar estilo del párrafo
    return this.applyParagraphStyle(fullText, paragraph.paragraphStyle);
  }

  /**
   * Procesa un elemento de párrafo (texto con estilos)
   */
  private processParagraphElement(element: docs_v1.Schema$ParagraphElement): string {
    if (!element.textRun?.content) {
      return '';
    }

    let text = element.textRun.content;
    const textStyle = element.textRun.textStyle || {};

    // Aplicar estilos de texto
    if (textStyle.bold) {
      text = `**${text.trim()}**`;
    }
    if (textStyle.italic) {
      text = `*${text.trim()}*`;
    }
    if (textStyle.underline) {
      text = `<u>${text.trim()}</u>`;
    }
    if (textStyle.strikethrough) {
      text = `~~${text.trim()}~~`;
    }

    return text;
  }

  /**
   * Aplica el estilo de párrafo (encabezados, listas, etc.)
   */
  private applyParagraphStyle(text: string, style?: docs_v1.Schema$ParagraphStyle | null): string {
    if (!style) {
      return text;
    }

    const namedStyle = style.namedStyleType;

    switch (namedStyle) {
      case 'HEADING_1':
        return `# ${text}`;
      case 'HEADING_2':
        return `## ${text}`;
      case 'HEADING_3':
        return `### ${text}`;
      case 'HEADING_4':
        return `#### ${text}`;
      case 'HEADING_5':
        return `##### ${text}`;
      case 'HEADING_6':
        return `###### ${text}`;
      case 'TITLE':
        return `# ${text}`;
      case 'SUBTITLE':
        return `## ${text}`;
      default:
        return text;
    }
  }
}
