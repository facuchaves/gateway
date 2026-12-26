import { EntityService } from '../../src/entity/entity.service';
import { GenericEntityRepository } from '../../src/entity/entity.repository';
import { EntityStatus } from '../../src/entity/entities/entity-status.enum';
import { buildCreateEntityDto } from '../helpers/entity.fixture';

describe('EntityService (unit)', () => {
  let service: EntityService;
  let repo: jest.Mocked<GenericEntityRepository>;

  const storedEntity = {
    id: 2,
    name: 'B',
    score: 10,
    description: null,
    active: true,
    status: EntityStatus.DRAFT,
    dueDate: null,
    contact: { email: 'b@example.com', phone: null },
  };

  beforeEach(() => {
    repo = {
      find: jest.fn(),
      findOne: jest.fn(),
      create: jest.fn(),
      preload: jest.fn(),
      save: jest.fn(),
      delete: jest.fn(),
    } as unknown as jest.Mocked<GenericEntityRepository>;

    service = new EntityService(repo);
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

  describe('deleteEntityById', () => {
    it('should delete the entity', async () => {
      await service.deleteEntityById(2);

      expect(repo.delete).toHaveBeenCalledWith(2);
    });
  });
});
