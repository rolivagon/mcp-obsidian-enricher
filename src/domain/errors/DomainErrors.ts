/**
 * Errores específicos del dominio
 */
export class DomainError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DomainError';
  }
}

/**
 * Error cuando no se encuentra un proveedor para una URL
 */
export class ProviderNotFoundError extends DomainError {
  constructor(url: string) {
    super(`No se encontró proveedor para la URL: ${url}`);
    this.name = 'ProviderNotFoundError';
  }
}

/**
 * Error durante la extracción de contenido
 */
export class ContentExtractionError extends DomainError {
  constructor(url: string, reason: string) {
    super(`Error extrayendo contenido de ${url}: ${reason}`);
    this.name = 'ContentExtractionError';
  }
}

/**
 * Error de configuración
 */
export class ConfigurationError extends DomainError {
  constructor(message: string) {
    super(`Error de configuración: ${message}`);
    this.name = 'ConfigurationError';
  }
}
