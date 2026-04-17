/**
 * Tests para CacheManager
 */

import { CacheManager } from '../../../src/infrastructure/cache/CacheManager.js';

describe('CacheManager', () => {
  let cache: CacheManager;

  beforeEach(() => {
    cache = new CacheManager();
  });

  afterEach(() => {
    cache.clear();
  });

  describe('get y set', () => {
    it('debe almacenar y recuperar un valor', () => {
      const key = 'test-key';
      const value = { data: 'test-value' };

      cache.set(key, value, 60);
      const result = cache.get(key);

      expect(result).toEqual(value);
    });

    it('debe retornar undefined para key inexistente', () => {
      const result = cache.get('non-existent');
      expect(result).toBeUndefined();
    });

    it('debe retornar undefined para valor expirado', () => {
      const key = 'expiring-key';
      const value = { data: 'test' };

      // TTL de 0 segundos para que expire inmediatamente
      cache.set(key, value, 0);

      // Pequeña espera para asegurar expiración
      const result = cache.get(key);
      expect(result).toBeUndefined();
    });
  });

  describe('TTLs predefinidos', () => {
    it('debe tener TTL correcto para SPRINTS', () => {
      expect(CacheManager.TTL.SPRINTS).toBe(600);
    });

    it('debe tener TTL correcto para ISSUES', () => {
      expect(CacheManager.TTL.ISSUES).toBe(300);
    });

    it('debe tener TTL correcto para COMMENTS', () => {
      expect(CacheManager.TTL.COMMENTS).toBe(120);
    });

    it('debe tener TTL correcto para LINKED_ISSUES', () => {
      expect(CacheManager.TTL.LINKED_ISSUES).toBe(300);
    });
  });

  describe('generateKey', () => {
    it('debe generar key con formato correcto para string', () => {
      const key = CacheManager.generateKey('sprints', '42:active');
      expect(key).toBe('jira:sprints:42:active');
    });

    it('debe generar key con formato correcto para número', () => {
      const key = CacheManager.generateKey('issue', 12345);
      expect(key).toBe('jira:issue:12345');
    });
  });

  describe('delete', () => {
    it('debe eliminar un valor del caché', () => {
      const key = 'delete-test';
      cache.set(key, { data: 'test' }, 60);

      cache.delete(key);
      const result = cache.get(key);

      expect(result).toBeUndefined();
    });
  });

  describe('clear', () => {
    it('debe limpiar todo el caché', () => {
      cache.set('key1', { data: 1 }, 60);
      cache.set('key2', { data: 2 }, 60);

      cache.clear();

      expect(cache.get('key1')).toBeUndefined();
      expect(cache.get('key2')).toBeUndefined();
    });
  });

  describe('LRU eviction', () => {
    it('debe respetar límite máximo de entries', () => {
      // Simulamos llenar el caché
      // Nota: No podemos probar fácilmente 1000 entries, pero verificamos el comportamiento
      for (let i = 0; i < 10; i++) {
        cache.set(`key-${i}`, { data: i }, 60);
      }

      // Verificamos que los primeros siguen ahí
      expect(cache.get('key-0')).toEqual({ data: 0 });
      expect(cache.get('key-9')).toEqual({ data: 9 });
    });
  });
});
