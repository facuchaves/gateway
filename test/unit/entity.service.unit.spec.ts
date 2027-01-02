import { Cache } from 'cache-manager';
import { EntityService } from '../../src/entity/entity.service';
import { GenericEntityRepository } from '../../src/entity/entity.repository';
import { EntityStatus } from '../../src/entity/entities/entity-status.enum';
import { StorageAdapter } from '../../src/storage/storage.adapter';
import { buildCreateEntityDto } from '../helpers/entity.fixture';
import { pngUpload } from '../helpers/image.fixture';

describe('EntityService (unit)', () => {
  let service: EntityService;
  let repo: jest.Mocked<GenericEntityRepository>;
  let storage: jest.Mocked<StorageAdapter>;
  let cacheManager: jest.Mocked<Cache>;

  const storedEntity = {
    id: 2,
    name: 'B',
    score: 10,
    description: null,
    active: true,
    status: EntityStatus.DRAFT,
    dueDate: null,
    contact: { email: 'b@example.com', phone: null },
    imageKey: null,
  };

  const queryBuilder = () => ({
    andWhere: jest.fn().mockReturnThis(),
    orderBy: jest.fn().mockReturnThis(),
    skip: jest.fn().mockReturnThis(),
    take: jest.fn().mockReturnThis(),
    getManyAndCount: jest.fn().mockResolvedValue([[storedEntity], 1]),
  });

  beforeEach(() => {
    repo = {
      find: jest.fn(),
      findOne: jest.fn(),
      createQueryBuilder: jest.fn(),
      create: jest.fn(),
      preload: jest.fn(),
      save: jest.fn(),
      delete: jest.fn(),
    } as unknown as jest.Mocked<GenericEntityRepository>;

    storage = {
      save: jest.fn(),
      delete: jest.fn(),
      getUrl: jest.fn((key) => `http://storage.local/${key}`),
    };
    cacheManager = {
      reset: jest.fn(),
    } as unknown as jest.Mocked<Cache>;

    service = new EntityService(repo, storage, cacheManager);
    jest.clearAllMocks();
  });

  describe('getAllEntities', () => {
    it('should return all entities from repository', async () => {
      repo.find.mockResolvedValue([storedEntity] as any);

      const result = await service.getAllEntities();

      expect(repo.find).toHaveBeenCalled();
      expect(result[0]).toMatchObject({ id: 2, name: 'B' });
    });
  });

  describe('listEntities', () => {
    it('should return a paginated list with search filters', async () => {
      const qb = queryBuilder();
      repo.createQueryBuilder.mockReturnValue(qb as any);

      const result = await service.listEntities({
        q: 'B',
        status: EntityStatus.DRAFT,
        active: true,
        page: 1,
        limit: 10,
      });

      expect(qb.andWhere).toHaveBeenCalledTimes(3);
      expect(result).toMatchObject({ total: 1, page: 1, limit: 10 });
      expect(result.items[0]).toMatchObject({ id: 2, name: 'B' });
    });

    it('should use defaults and the search alias', async () => {
      const qb = queryBuilder();
      repo.createQueryBuilder.mockReturnValue(qb as any);

      const result = await service.listEntities({
        search: 'B',
        order: 'desc',
        sort: 'score',
      });

      expect(qb.andWhere).toHaveBeenCalledWith('entity.name LIKE :term', {
        term: '%B%',
      });
      expect(qb.orderBy).toHaveBeenCalledWith('entity.score', 'DESC');
      expect(qb.skip).toHaveBeenCalledWith(0);
      expect(qb.take).toHaveBeenCalledWith(10);
      expect(result).toMatchObject({ page: 1, limit: 10 });
    });

    it('should list without filters', async () => {
      const qb = queryBuilder();
      repo.createQueryBuilder.mockReturnValue(qb as any);

      await service.listEntities();

      expect(qb.andWhere).not.toHaveBeenCalled();
      expect(qb.orderBy).toHaveBeenCalledWith('entity.name', 'ASC');
    });
  });

  describe('getEntityById', () => {
    it('should return entity when it exists', async () => {
      repo.findOne.mockResolvedValue(storedEntity as any);

      const result = await service.getEntityById(2);

      expect(result).toMatchObject({ id: 2, name: 'B' });
    });

    it('should throw an exception when entity does not exist', async () => {
      repo.findOne.mockResolvedValue(undefined as any);

      await expect(service.getEntityById(99)).rejects.toThrow();
    });
  });

  describe('createNewEntity', () => {
    it('should create entity and return it', async () => {
      const dto = buildCreateEntityDto({ name: 'Test', score: 5 });
      repo.save.mockResolvedValue({ id: 10, ...dto } as any);

      const result = await service.createEntity(dto);

      expect(result).toMatchObject({ id: 10, name: 'Test', score: 5 });
      expect(cacheManager.reset).toHaveBeenCalled();
    });
  });

  describe('replaceEntityById', () => {
    it('should throw an exception when entity does not exist', async () => {
      repo.findOne.mockResolvedValue(undefined as any);

      await expect(
        service.replaceEntityById(1, buildCreateEntityDto({ name: 'New' })),
      ).rejects.toThrow();

      expect(repo.save).not.toHaveBeenCalled();
    });

    it('should replace the full model without using body id', async () => {
      repo.findOne.mockResolvedValue({ ...storedEntity } as any);
      repo.save.mockImplementation(async (value) => value as any);

      const result = await service.replaceEntityById(
        2,
        buildCreateEntityDto({ name: 'New', score: 40 }),
      );

      expect(result).toMatchObject({ id: 2, name: 'New', score: 40 });
    });

    it('should store omitted optional fields as null', async () => {
      repo.findOne.mockResolvedValue({
        ...storedEntity,
        description: 'old',
        dueDate: '2026-01-01',
        contact: { email: 'b@example.com', phone: '111' },
      } as any);
      repo.save.mockImplementation(async (value) => value as any);

      const result = await service.replaceEntityById(2, {
        name: 'New',
        score: 40,
        active: false,
        status: EntityStatus.ARCHIVED,
        contact: { email: 'new@example.com' },
      });

      expect(result).toMatchObject({
        description: null,
        dueDate: null,
        contact: { email: 'new@example.com', phone: null },
      });
    });
  });

  describe('patchEntityById', () => {
    it('should reject an empty patch', async () => {
      await expect(service.patchEntityById(1, {})).rejects.toThrow();
    });

    it('should reject a patch with only undefined fields', async () => {
      await expect(
        service.patchEntityById(1, { name: undefined }),
      ).rejects.toThrow();
    });

    it('should throw when the entity does not exist', async () => {
      repo.findOne.mockResolvedValue(undefined as any);

      await expect(
        service.patchEntityById(99, { active: false }),
      ).rejects.toThrow();
    });

    it('should update only one field', async () => {
      repo.findOne.mockResolvedValue({
        ...storedEntity,
        contact: { ...storedEntity.contact },
      } as any);
      repo.save.mockImplementation(async (value) => value as any);

      const result = await service.patchEntityById(2, { active: false });

      expect(result.active).toBe(false);
      expect(result.name).toBe('B');
    });

    it('should update every writable field', async () => {
      repo.findOne.mockResolvedValue({
        ...storedEntity,
        contact: { ...storedEntity.contact },
      } as any);
      repo.save.mockImplementation(async (value) => value as any);

      const result = await service.patchEntityById(2, {
        name: 'C',
        score: 3,
        description: 'patched',
        active: false,
        status: EntityStatus.ACTIVE,
        dueDate: '2026-06-01',
        contact: { email: 'c@example.com', phone: '222' },
      });

      expect(result).toMatchObject({
        name: 'C',
        score: 3,
        description: 'patched',
        active: false,
        status: EntityStatus.ACTIVE,
        dueDate: '2026-06-01',
        contact: { email: 'c@example.com', phone: '222' },
      });
    });

    it('should keep the current phone when contact omits it', async () => {
      repo.findOne.mockResolvedValue({
        ...storedEntity,
        contact: { email: 'b@example.com', phone: '111' },
      } as any);
      repo.save.mockImplementation(async (value) => value as any);

      const result = await service.patchEntityById(2, {
        contact: { email: 'keep@example.com' },
      });

      expect(result.contact).toEqual({
        email: 'keep@example.com',
        phone: '111',
      });
    });

    it('should reject an empty contact object', async () => {
      await expect(
        service.patchEntityById(2, { contact: {} }),
      ).rejects.toThrow();
    });

    it('should keep the current email when contact omits it', async () => {
      repo.findOne.mockResolvedValue({
        ...storedEntity,
        contact: { email: 'b@example.com', phone: '111' },
      } as any);
      repo.save.mockImplementation(async (value) => value as any);

      const result = await service.patchEntityById(2, {
        contact: { phone: '333' } as any,
      });

      expect(result.contact).toEqual({
        email: 'b@example.com',
        phone: '333',
      });
    });
  });

  describe('uploadEntityImage', () => {
    const pngFile = pngUpload();

    it('should reject a missing file', async () => {
      await expect(
        service.uploadEntityImage(2, undefined as any),
      ).rejects.toThrow();
    });

    it('should reject an unsupported type', async () => {
      await expect(
        service.uploadEntityImage(2, {
          buffer: Buffer.from('nope'),
          mimetype: 'text/plain',
          originalname: 'notes.txt',
          size: 4,
        }),
      ).rejects.toThrow();
    });

    it('should reject an invalid size', async () => {
      await expect(
        service.uploadEntityImage(2, {
          ...pngFile,
          buffer: Buffer.alloc(0),
          size: 0,
        }),
      ).rejects.toThrow();

      await expect(
        service.uploadEntityImage(2, {
          ...pngFile,
          size: 2 * 1024 * 1024 + 1,
        }),
      ).rejects.toThrow();
    });

    it('should throw when the entity does not exist', async () => {
      repo.findOne.mockResolvedValue(undefined as any);

      await expect(service.uploadEntityImage(99, pngFile)).rejects.toThrow();
    });

    it('should replace an existing image', async () => {
      repo.findOne.mockResolvedValue({
        ...storedEntity,
        imageKey: 'entities/2/old.png',
      } as any);
      repo.save.mockImplementation(async (value) => value as any);

      const result = await service.uploadEntityImage(2, pngFile);

      expect(storage.save).toHaveBeenCalled();
      expect(storage.delete).toHaveBeenCalledWith('entities/2/old.png');
      expect(result.imageUrl).toContain('entities/2/');
    });

    it('should delete the new file when saving the entity fails', async () => {
      repo.findOne.mockResolvedValue({ ...storedEntity } as any);
      repo.save.mockRejectedValue(new Error('db down'));

      await expect(service.uploadEntityImage(2, pngFile)).rejects.toThrow(
        'db down',
      );
      expect(storage.delete).toHaveBeenCalled();
    });
  });

  describe('deleteEntityImage', () => {
    it('should throw when the entity does not exist', async () => {
      repo.findOne.mockResolvedValue(undefined as any);

      await expect(service.deleteEntityImage(99)).rejects.toThrow();
    });

    it('should leave the entity unchanged when there is no image', async () => {
      repo.findOne.mockResolvedValue({ ...storedEntity } as any);

      const result = await service.deleteEntityImage(2);

      expect(storage.delete).not.toHaveBeenCalled();
      expect(result.imageUrl).toBeNull();
    });
  });

  describe('deleteEntityById', () => {
    it('should delete the stored image before removing the entity', async () => {
      repo.findOne.mockResolvedValue({
        ...storedEntity,
        imageKey: 'entities/2/old.png',
      } as any);

      await service.deleteEntityById(2);

      expect(storage.delete).toHaveBeenCalledWith('entities/2/old.png');
      expect(repo.delete).toHaveBeenCalledWith(2);
      expect(cacheManager.reset).toHaveBeenCalled();
    });

    it('should throw when the entity does not exist', async () => {
      repo.findOne.mockResolvedValue(undefined as any);

      await expect(service.deleteEntityById(99)).rejects.toThrow();
      expect(repo.delete).not.toHaveBeenCalled();
    });
  });
});
