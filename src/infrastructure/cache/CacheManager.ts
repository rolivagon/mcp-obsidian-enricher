/**
 * CacheManager - Implementación de caché LRU para Jira API
 * Usa lru-cache para almacenar respuestas en memoria con TTL
 */

import { LRUCache } from 'lru-cache';

interface CacheEntry<T> {
  data: T;
  expiresAt: number;
}

export class CacheManager {
  private cache: LRUCache<string, CacheEntry<unknown>>;
  private readonly maxEntries = 1000;

  constructor() {
    this.cache = new LRUCache({
      max: this.maxEntries,
      updateAgeOnGet: true,
      updateAgeOnHas: true,
    });
  }

  /**
   * Obtiene un valor del caché si existe y no ha expirado
   */
  get<T>(key: string): T | undefined {
    const entry = this.cache.get(key);
    if (!entry) {
      return undefined;
    }

    // Verificar si expiró
    if (Date.now() > entry.expiresAt) {
      this.cache.delete(key);
      return undefined;
    }

    return entry.data as T;
  }

  /**
   * Almacena un valor en el caché con TTL
   */
  set<T>(key: string, value: T, ttlSeconds: number): void {
    const expiresAt = Date.now() + ttlSeconds * 1000;
    this.cache.set(key, { data: value, expiresAt });
  }

  /**
   * Elimina una entrada del caché
   */
  delete(key: string): void {
    this.cache.delete(key);
  }

  /**
   * Limpia todo el caché
   */
  clear(): void {
    this.cache.clear();
  }

  /**
   * Genera una key estandarizada para recursos Jira
   */
  static generateKey(resource: string, id: string | number): string {
    return `jira:${resource}:${id}`;
  }

  /**
   * TTLs predefinidos para diferentes tipos de recursos
   */
  static readonly TTL = {
    SPRINTS: 600, // 10 minutos
    ISSUES: 300, // 5 minutos
    COMMENTS: 120, // 2 minutos
    LINKED_ISSUES: 300, // 5 minutos
  } as const;
}
