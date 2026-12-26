import { EntityService } from '../../src/entity/entity.service';
import { GenericEntityRepository } from '../../src/entity/entity.repository';
import { EntityStatus } from '../../src/entity/entities/entity-status.enum';
import { StorageAdapter } from '../../src/storage/storage.adapter';
import { buildCreateEntityDto } from '../helpers/entity.fixture';

describe('EntityService (unit)', () => {
  let service: EntityService;
  let repo: jest.Mocked<GenericEntityRepository>;
  let storage: jest.Mocked<StorageAdapter>;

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

    service = new EntityService(repo, storage);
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
    it('should return a paginated list', async () => {
      const qb = {
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        take: jest.fn().mockReturnThis(),
        getManyAndCount: jest.fn().mockResolvedValue([[storedEntity], 1]),
      };
      repo.createQueryBuilder.mockReturnValue(qb as any);

      const result = await service.listEntities({ q: 'B', page: 1, limit: 10 });

      expect(qb.andWhere).toHaveBeenCalled();
      expect(result).toMatchObject({ total: 1, page: 1, limit: 10 });
      expect(result.items[0]).toMatchObject({ id: 2, name: 'B' });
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
  });

  describe('patchEntityById', () => {
    it('should reject an empty patch', async () => {
      await expect(service.patchEntityById(1, {})).rejects.toThrow();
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
  });

  describe('uploadEntityImage', () => {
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
  });
});
