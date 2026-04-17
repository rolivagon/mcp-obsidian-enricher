import { jest, describe, it, expect, beforeEach } from '@jest/globals';
import { FetchExternalContext } from '../../src/application/FetchExternalContext.js';
import {
  IContentProviderFactory,
  ExternalContent,
  ContentSource,
  ProviderNotFoundError,
} from '../../src/domain/index.js';

// Mock para el factory de proveedores
const createMockFactory = (): any => ({
  getProviderForUrl: jest.fn(),
  registerProvider: jest.fn(),
  listProviders: jest.fn(),
});

describe('FetchExternalContext', () => {
  let useCase: FetchExternalContext;
  let mockFactory: any;

  beforeEach(() => {
    mockFactory = createMockFactory();
    useCase = new FetchExternalContext(mockFactory);
  });

  describe('execute', () => {
    it('debe extraer contenido de una URL exitosamente', async () => {
      const mockContent: ExternalContent = {
        id: 'TEST-123',
        source: ContentSource.JIRA,
        url: 'https://test.atlassian.net/browse/TEST-123',
        title: 'Test Issue',
        content: 'Issue description',
      };

      mockFactory.getProviderForUrl.mockReturnValue({
        name: 'jira',
        canHandle: jest.fn(),
        extract: jest.fn().mockResolvedValue(mockContent),
      });

      const result = await useCase.execute({
        urls: ['https://test.atlassian.net/browse/TEST-123'],
      });

      expect(result.contents).toHaveLength(1);
      expect(result.contents[0]).toEqual(mockContent);
      expect(result.errors).toHaveLength(0);
      expect(result.summary).toEqual({
        total: 1,
        successful: 1,
        failed: 0,
      });
    });

    it('debe manejar múltiples URLs', async () => {
      mockFactory.getProviderForUrl.mockReturnValue({
        name: 'jira',
        canHandle: jest.fn(),
        extract: jest.fn().mockResolvedValue({
          id: 'TEST-123',
          source: ContentSource.JIRA,
          url: 'https://test.atlassian.net/browse/TEST-123',
          title: 'Test',
          content: 'Content',
        }),
      });

      const result = await useCase.execute({
        urls: [
          'https://test.atlassian.net/browse/TEST-1',
          'https://test.atlassian.net/browse/TEST-2',
          'https://test.atlassian.net/browse/TEST-3',
        ],
      });

      expect(result.contents).toHaveLength(3);
      expect(result.summary.total).toBe(3);
      expect(result.summary.successful).toBe(3);
    });

    it('debe capturar errores sin detener el procesamiento', async () => {
      mockFactory.getProviderForUrl
        .mockReturnValueOnce({
          name: 'jira',
          canHandle: jest.fn(),
          extract: jest.fn().mockResolvedValue({
            id: 'TEST-1',
            source: ContentSource.JIRA,
            url: 'https://test.atlassian.net/browse/TEST-1',
            title: 'Success',
            content: 'Content',
          }),
        })
        .mockImplementationOnce(() => {
          throw new ProviderNotFoundError('https://unknown.com/test');
        });

      const result = await useCase.execute({
        urls: ['https://test.atlassian.net/browse/TEST-1', 'https://unknown.com/test'],
      });

      expect(result.contents).toHaveLength(1);
      expect(result.errors).toHaveLength(1);
      expect(result.errors[0]).toEqual({
        url: 'https://unknown.com/test',
        error: 'No se encontró proveedor para la URL: https://unknown.com/test',
      });
      expect(result.summary).toEqual({
        total: 2,
        successful: 1,
        failed: 1,
      });
    });

    it('debe pasar opciones de extracción al proveedor', async () => {
      const mockProvider = {
        name: 'jira',
        canHandle: jest.fn(),
        extract: jest.fn().mockResolvedValue({
          id: 'TEST-123',
          source: ContentSource.JIRA,
          url: 'https://test.atlassian.net/browse/TEST-123',
          title: 'Test',
          content: 'Content',
        }),
      };

      mockFactory.getProviderForUrl.mockReturnValue(mockProvider);

      await useCase.execute({
        urls: ['https://test.atlassian.net/browse/TEST-123'],
        options: {
          includeComments: true,
          format: 'markdown',
          detailLevel: 'full',
        },
      });

      expect(mockProvider.extract).toHaveBeenCalledWith(
        'https://test.atlassian.net/browse/TEST-123',
        {
          includeComments: true,
          format: 'markdown',
          detailLevel: 'full',
        }
      );
    });

    it('debe manejar errores desconocidos', async () => {
      mockFactory.getProviderForUrl.mockReturnValue({
        name: 'jira',
        canHandle: jest.fn(),
        extract: jest.fn().mockRejectedValue(new Error('Network error')),
      });

      const result = await useCase.execute({
        urls: ['https://test.atlassian.net/browse/TEST-123'],
      });

      expect(result.contents).toHaveLength(0);
      expect(result.errors).toHaveLength(1);
      expect(result.errors[0].error).toBe('Network error');
    });
  });
});
