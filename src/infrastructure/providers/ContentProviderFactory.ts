import {
  IContentProvider,
  IContentProviderFactory,
  ProviderNotFoundError,
} from '../../domain/index.js';

/**
 * Implementación de la factory de proveedores
 * Registra y gestiona los proveedores de contenido disponibles
 */
export class ContentProviderFactory implements IContentProviderFactory {
  private providers: IContentProvider[] = [];

  registerProvider(provider: IContentProvider): void {
    this.providers.push(provider);
  }

  getProviderForUrl(url: string): IContentProvider {
    const provider = this.providers.find(p => p.canHandle(url));
    if (!provider) {
      throw new ProviderNotFoundError(url);
    }
    return provider;
  }

  listProviders(): IContentProvider[] {
    return [...this.providers];
  }
}
