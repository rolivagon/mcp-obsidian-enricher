import { JiraProvider } from '../../src/infrastructure/providers/JiraProvider';
import { ContentSource, ContentExtractionError } from '../../src/domain';

describe('JiraProvider', () => {
  let provider: JiraProvider;

  beforeEach(() => {
    provider = new JiraProvider('test.atlassian.net');
  });

  describe('canHandle', () => {
    it('debe retornar true para URLs válidas de Jira', () => {
      const validUrls = [
        'https://test.atlassian.net/browse/PROJ-123',
        'https://test.atlassian.net/browse/ABC-1',
        'https://test.atlassian.net/browse/MYPROJECT-9999',
      ];

      validUrls.forEach(url => {
        expect(provider.canHandle(url)).toBe(true);
      });
    });

    it('debe retornar false para URLs inválidas', () => {
      const invalidUrls = [
        'https://other.atlassian.net/browse/PROJ-123',
        'https://test.atlassian.net/issues/PROJ-123',
        'https://slack.com/archives/C123',
        'https://docs.google.com/document/d/abc',
      ];

      invalidUrls.forEach(url => {
        expect(provider.canHandle(url)).toBe(false);
      });
    });
  });

  describe('extract', () => {
    it('debe lanzar ContentExtractionError (no implementado aún)', async () => {
      await expect(
        provider.extract('https://test.atlassian.net/browse/PROJ-123')
      ).rejects.toThrow(ContentExtractionError);
    });
  });

  describe('properties', () => {
    it('debe tener el nombre correcto', () => {
      expect(provider.name).toBe('jira');
    });

    it('debe tener el source correcto', () => {
      expect((provider as any).source).toBe(ContentSource.JIRA);
    });
  });
});
