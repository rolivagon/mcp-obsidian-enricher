import { ContentProviderFactory } from '../../src/infrastructure/providers/ContentProviderFactory';
import {
  JiraProvider,
  SlackProvider,
  GoogleDocsProvider,
} from '../../src/infrastructure/providers';
import { ProviderNotFoundError } from '../../src/domain';

describe('ContentProviderFactory', () => {
  let factory: ContentProviderFactory;

  beforeEach(() => {
    factory = new ContentProviderFactory();
  });

  describe('registerProvider', () => {
    it('debe registrar un proveedor correctamente', () => {
      const provider = new JiraProvider('test.atlassian.net');
      factory.registerProvider(provider);

      const providers = factory.listProviders();
      expect(providers).toHaveLength(1);
      expect(providers[0].name).toBe('jira');
    });

    it('debe permitir registrar múltiples proveedores', () => {
      factory.registerProvider(new JiraProvider('test.atlassian.net'));
      factory.registerProvider(new SlackProvider());
      factory.registerProvider(new GoogleDocsProvider());

      expect(factory.listProviders()).toHaveLength(3);
    });
  });

  describe('getProviderForUrl', () => {
    it('debe retornar el proveedor correcto para una URL de Jira', () => {
      factory.registerProvider(new JiraProvider('test.atlassian.net'));
      factory.registerProvider(new SlackProvider());

      const provider = factory.getProviderForUrl(
        'https://test.atlassian.net/browse/PROJ-123'
      );

      expect(provider.name).toBe('jira');
    });

    it('debe retornar el proveedor correcto para una URL de Slack', () => {
      factory.registerProvider(new JiraProvider('test.atlassian.net'));
      factory.registerProvider(new SlackProvider());

      const provider = factory.getProviderForUrl(
        'https://company.slack.com/archives/C123456/p1234567890'
      );

      expect(provider.name).toBe('slack');
    });

    it('debe retornar el proveedor correcto para una URL de Google Docs', () => {
      factory.registerProvider(new GoogleDocsProvider());

      const provider = factory.getProviderForUrl(
        'https://docs.google.com/document/d/abc123/edit'
      );

      expect(provider.name).toBe('google_docs');
    });

    it('debe lanzar ProviderNotFoundError cuando no hay proveedor para la URL', () => {
      factory.registerProvider(new JiraProvider('test.atlassian.net'));

      expect(() =>
        factory.getProviderForUrl('https://unknown.com/something')
      ).toThrow(ProviderNotFoundError);
    });
  });

  describe('listProviders', () => {
    it('debe retornar array vacío cuando no hay proveedores', () => {
      expect(factory.listProviders()).toEqual([]);
    });

    it('debe retornar copia del array de proveedores', () => {
      factory.registerProvider(new JiraProvider('test.atlassian.net'));

      const providers1 = factory.listProviders();
      const providers2 = factory.listProviders();

      expect(providers1).not.toBe(providers2);
      expect(providers1).toEqual(providers2);
    });
  });
});
