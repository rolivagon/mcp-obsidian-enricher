import { jest, beforeEach, afterEach, describe, it, expect } from '@jest/globals';
import { ContentSource, ContentExtractionError } from '../../src/domain';
import type { GoogleDocsProvider } from '../../src/infrastructure/providers/GoogleDocsProvider';

// Estado mutable para controlar el mock
const mockState = {
  documentsResponse: null as any,
  shouldThrowError: null as { code: number; message: string } | null,
  authConfig: null as { keyFile?: string; scopes: string[] } | null,
};

// Resetear el estado del mock
function resetMockState(): void {
  mockState.documentsResponse = null;
  mockState.shouldThrowError = null;
  mockState.authConfig = null;
}

// Mock de googleapis usando unstable_mockModule para ESM
jest.unstable_mockModule('googleapis', () => {
  const mockDocumentsGet = jest.fn().mockImplementation(() => {
    if (mockState.shouldThrowError) {
      const error = new Error(mockState.shouldThrowError.message);
      (error as any).code = mockState.shouldThrowError.code;
      throw error;
    }
    return Promise.resolve(mockState.documentsResponse);
  });

  // docs.documents debe ser el objeto directamente, no una función
  const mockDocuments = {
    get: mockDocumentsGet,
  };

  // google.docs() retorna { documents: ... }
  const mockDocs = jest.fn().mockReturnValue({
    documents: mockDocuments,
  });

  const mockGoogleAuth = jest.fn().mockImplementation((config: any) => {
    mockState.authConfig = config;

    // Simular error cuando no hay credenciales (ni keyFile ni ADC)
    if (!config.keyFile && mockState.shouldThrowError?.message?.includes('default credentials')) {
      throw new Error('Could not load the default credentials');
    }

    return {
      getClient: (jest as any).fn().mockImplementation(() => Promise.resolve({})),
    };
  });

  return {
    google: {
      auth: {
        GoogleAuth: mockGoogleAuth,
      },
      docs: mockDocs,
    },
  };
});

describe('GoogleDocsProvider', () => {
  let provider: GoogleDocsProvider;
  let GoogleDocsProviderClass: typeof GoogleDocsProvider;
  const originalEnv = process.env;

  beforeEach(async () => {
    // Restaurar variables de entorno
    process.env = { ...originalEnv };

    // Importar el provider DESPUÉS de establecer el mock
    const module = await import('../../src/infrastructure/providers/GoogleDocsProvider.js');
    GoogleDocsProviderClass = module.GoogleDocsProvider;
    provider = new GoogleDocsProviderClass();
    resetMockState();
    jest.clearAllMocks();
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  describe('canHandle', () => {
    it('debe retornar true para URLs válidas de Google Docs', () => {
      const validUrls = [
        'https://docs.google.com/document/d/abc123/edit',
        'https://docs.google.com/document/d/DOCUMENT_ID_123/view',
        'https://docs.google.com/document/d/xYz789_ABC/preview',
      ];

      validUrls.forEach(url => {
        expect(provider.canHandle(url)).toBe(true);
      });
    });

    it('debe retornar false para URLs inválidas', () => {
      const invalidUrls = [
        'https://docs.google.com/spreadsheets/d/abc123/edit',
        'https://drive.google.com/file/d/abc123/view',
        'https://test.atlassian.net/browse/PROJ-123',
        'https://company.slack.com/archives/C123',
      ];

      invalidUrls.forEach(url => {
        expect(provider.canHandle(url)).toBe(false);
      });
    });
  });

  describe('extract', () => {
    it('debe extraer contenido exitosamente usando Service Account', async () => {
      // Arrange: Configurar Service Account
      process.env.GOOGLE_SERVICE_ACCOUNT_PATH = './test-credentials.json';

      mockState.documentsResponse = {
        data: {
          documentId: 'abc123',
          title: 'Mi Documento de Prueba',
          body: {
            content: [
              {
                paragraph: {
                  elements: [
                    {
                      textRun: {
                        content: 'Este es el contenido del documento.',
                        textStyle: {},
                      },
                    },
                  ],
                },
              },
            ],
          },
        },
      };

      // Act
      const result = await provider.extract('https://docs.google.com/document/d/abc123/edit');

      // Assert
      expect(result).toMatchObject({
        source: ContentSource.GOOGLE_DOCS,
        url: 'https://docs.google.com/document/d/abc123/edit',
        title: 'Mi Documento de Prueba',
      });
      expect(result.content).toContain('Este es el contenido del documento.');
      expect(mockState.authConfig).toMatchObject({
        keyFile: './test-credentials.json',
      });
    });

    it('debe extraer contenido exitosamente usando ADC (sin Service Account)', async () => {
      // Arrange: Sin Service Account configurado (usará ADC)
      delete process.env.GOOGLE_SERVICE_ACCOUNT_PATH;

      mockState.documentsResponse = {
        data: {
          documentId: 'abc456',
          title: 'Documento con ADC',
          body: {
            content: [
              {
                paragraph: {
                  elements: [
                    {
                      textRun: {
                        content: 'Contenido usando ADC.',
                        textStyle: {},
                      },
                    },
                  ],
                },
              },
            ],
          },
        },
      };

      // Act
      const result = await provider.extract('https://docs.google.com/document/d/abc456/edit');

      // Assert
      expect(result).toMatchObject({
        source: ContentSource.GOOGLE_DOCS,
        url: 'https://docs.google.com/document/d/abc456/edit',
        title: 'Documento con ADC',
      });
      // Verificar que NO se usó keyFile (ADC)
      expect(mockState.authConfig?.keyFile).toBeUndefined();
    });

    it('debe formatear correctamente encabezados, listas y negritas', async () => {
      // Arrange: Configurar mock con documento formateado
      mockState.documentsResponse = {
        data: {
          documentId: 'styled-doc',
          title: 'Documento Formateado',
          body: {
            content: [
              {
                paragraph: {
                  paragraphStyle: { namedStyleType: 'HEADING_1' },
                  elements: [{ textRun: { content: 'Título Principal' } }],
                },
              },
              {
                paragraph: {
                  paragraphStyle: { namedStyleType: 'HEADING_2' },
                  elements: [{ textRun: { content: 'Subtítulo' } }],
                },
              },
              {
                paragraph: {
                  paragraphStyle: { namedStyleType: 'NORMAL_TEXT' },
                  elements: [
                    {
                      textRun: {
                        content: 'Texto normal con ',
                        textStyle: {},
                      },
                    },
                    {
                      textRun: {
                        content: 'negrita',
                        textStyle: { bold: true },
                      },
                    },
                    {
                      textRun: {
                        content: ' y ',
                        textStyle: {},
                      },
                    },
                    {
                      textRun: {
                        content: 'cursiva',
                        textStyle: { italic: true },
                      },
                    },
                  ],
                },
              },
            ],
          },
        },
      };

      // Act
      const result = await provider.extract('https://docs.google.com/document/d/styled-doc/edit');

      // Assert
      expect(result.content).toContain('# Título Principal');
      expect(result.content).toContain('## Subtítulo');
      expect(result.content).toContain('**negrita**');
      expect(result.content).toContain('*cursiva*');
    });

    it('debe lanzar ContentExtractionError cuando el documento no existe (404)', async () => {
      // Arrange: Configurar mock para lanzar error 404
      mockState.shouldThrowError = {
        code: 404,
        message: 'Document not found',
      };

      // Act & Assert
      await expect(
        provider.extract('https://docs.google.com/document/d/nonexistent/edit')
      ).rejects.toThrow(ContentExtractionError);

      await expect(
        provider.extract('https://docs.google.com/document/d/nonexistent/edit')
      ).rejects.toThrow(/Document not found/);
    });

    it('debe lanzar ContentExtractionError cuando no hay permisos (403)', async () => {
      // Arrange: Configurar mock para lanzar error 403
      mockState.shouldThrowError = {
        code: 403,
        message: 'Insufficient permissions',
      };

      // Act & Assert
      await expect(
        provider.extract('https://docs.google.com/document/d/private/edit')
      ).rejects.toThrow(ContentExtractionError);

      await expect(
        provider.extract('https://docs.google.com/document/d/private/edit')
      ).rejects.toThrow(/Insufficient permissions/);
    });

    it('debe lanzar ContentExtractionError cuando ADC no está configurado', async () => {
      // Arrange: Sin Service Account y simular que ADC no está configurado
      delete process.env.GOOGLE_SERVICE_ACCOUNT_PATH;
      mockState.shouldThrowError = {
        code: 0,
        message: 'Could not load the default credentials',
      };

      // Act & Assert
      await expect(
        provider.extract('https://docs.google.com/document/d/abc123/edit')
      ).rejects.toThrow(ContentExtractionError);

      await expect(
        provider.extract('https://docs.google.com/document/d/abc123/edit')
      ).rejects.toThrow(/gcloud auth application-default login/);
    });

    it('debe manejar documentos vacíos correctamente', async () => {
      // Arrange: Configurar mock con documento vacío
      mockState.documentsResponse = {
        data: {
          documentId: 'empty-doc',
          title: 'Documento Vacío',
          body: {
            content: [],
          },
        },
      };

      // Act
      const result = await provider.extract('https://docs.google.com/document/d/empty-doc/edit');

      // Assert
      expect(result.content).toBe('');
      expect(result.title).toBe('Documento Vacío');
    });
  });

  describe('extractIdFromUrl', () => {
    it('debe extraer el ID correctamente de diferentes formatos de URL', () => {
      const testCases = [
        {
          url: 'https://docs.google.com/document/d/ABC123/edit',
          expected: 'ABC123',
        },
        {
          url: 'https://docs.google.com/document/d/DOC_ID_123/view',
          expected: 'DOC_ID_123',
        },
        {
          url: 'https://docs.google.com/document/d/xYz789_ABC/preview',
          expected: 'xYz789_ABC',
        },
        {
          url: 'https://docs.google.com/document/d/ABC123',
          expected: 'ABC123',
        },
      ];

      testCases.forEach(({ url, expected }) => {
        const result = (provider as any).extractIdFromUrl(url);
        expect(result).toBe(expected);
      });
    });

    it('debe retornar null para URLs inválidas', () => {
      const result = (provider as any).extractIdFromUrl('https://invalid-url.com/doc');
      expect(result).toBeNull();
    });
  });

  describe('properties', () => {
    it('debe tener el nombre correcto', () => {
      expect(provider.name).toBe('google_docs');
    });

    it('debe tener el source correcto', () => {
      expect((provider as any).source).toBe(ContentSource.GOOGLE_DOCS);
    });
  });
});
