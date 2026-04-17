/**
 * Tests para GetJiraSprints
 */

import { GetJiraSprints } from '../../../src/application/GetJiraSprints.js';
import { JiraApiClient } from '../../../src/infrastructure/jira/JiraApiClient.js';
import { CacheManager } from '../../../src/infrastructure/cache/CacheManager.js';
import { JiraSprint } from '../../../src/infrastructure/jira/types.js';

// Mock dependencies
jest.mock('../../../src/infrastructure/jira/JiraApiClient.js');
jest.mock('../../../src/infrastructure/cache/CacheManager.js');

describe('GetJiraSprints', () => {
  let getJiraSprints: GetJiraSprints;
  let mockJiraClient: jest.Mocked<JiraApiClient>;
  let mockCache: jest.Mocked<CacheManager>;

  beforeEach(() => {
    jest.clearAllMocks();

    mockJiraClient = {
      getBoardSprints: jest.fn(),
    } as any;

    mockCache = {
      get: jest.fn(),
      set: jest.fn(),
    } as any;

    getJiraSprints = new GetJiraSprints(mockJiraClient, mockCache);
  });

  describe('execute', () => {
    it('debe retornar sprints desde caché si existen', async () => {
      const mockSprints: JiraSprint[] = [{ id: 1, name: 'Sprint 1', state: 'active', self: '' }];

      mockCache.get.mockReturnValue(mockSprints);

      const result = await getJiraSprints.execute({
        boardId: 42,
        state: 'active',
      });

      expect(result.sprints).toEqual(mockSprints);
      expect(mockJiraClient.getBoardSprints).not.toHaveBeenCalled();
    });

    it('debe obtener sprints desde Jira si no están en caché', async () => {
      const mockSprints: JiraSprint[] = [
        { id: 1, name: 'Sprint 1', state: 'active', self: '' },
        { id: 2, name: 'Sprint 2', state: 'future', self: '' },
      ];

      mockCache.get.mockReturnValue(undefined);
      mockJiraClient.getBoardSprints.mockResolvedValue(mockSprints);

      const result = await getJiraSprints.execute({
        boardId: 42,
        state: 'active',
      });

      expect(result.sprints).toEqual(mockSprints);
      expect(mockJiraClient.getBoardSprints).toHaveBeenCalledWith(42, 'active');
      expect(mockCache.set).toHaveBeenCalled();
    });

    it('debe paginar resultados correctamente', async () => {
      const mockSprints: JiraSprint[] = Array.from({ length: 10 }, (_, i) => ({
        id: i + 1,
        name: `Sprint ${i + 1}`,
        state: 'active',
        self: '',
      }));

      mockCache.get.mockReturnValue(mockSprints);

      const result = await getJiraSprints.execute({
        boardId: 42,
        limit: 5,
        offset: 2,
      });

      expect(result.sprints).toHaveLength(5);
      expect(result.sprints[0].id).toBe(3); // Offset 2 = empezar desde el 3ro
      expect(result.pagination.hasMore).toBe(true);
      expect(result.total).toBe(10);
    });

    it('debe usar valores por defecto correctamente', async () => {
      mockCache.get.mockReturnValue([]);
      mockJiraClient.getBoardSprints.mockResolvedValue([]);

      await getJiraSprints.execute({
        boardId: 42,
      });

      expect(mockJiraClient.getBoardSprints).toHaveBeenCalledWith(42, 'active');
    });
  });
});
