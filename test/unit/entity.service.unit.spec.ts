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

  describe('updateEntityById', () => {
    it('should throw an exception when entity does not exist', async () => {
      repo.preload.mockResolvedValue(undefined as any);

      await expect(
        service.updateEntityById(1, buildCreateEntityDto({ name: 'New' }) as any),
      ).rejects.toThrow();

      expect(repo.save).not.toHaveBeenCalled();
    });

    it('should update an existing entity and normalize phone', async () => {
      repo.create.mockImplementation((value) => value as any);
      repo.preload.mockResolvedValue({ ...storedEntity, name: 'New' } as any);
      repo.save.mockImplementation(async (value) => value as any);

      const result = await service.updateEntityById(2, {
        ...storedEntity,
        name: 'New',
        contact: { email: 'new@example.com' },
      } as any);

      expect(repo.create).toHaveBeenCalledWith(
        expect.objectContaining({
          contact: { email: 'new@example.com', phone: null },
        }),
      );
      expect(result.name).toBe('New');
    });

    it('should keep contact undefined when the body omits it', async () => {
      repo.create.mockImplementation((value) => value as any);
      repo.preload.mockResolvedValue({ ...storedEntity } as any);
      repo.save.mockImplementation(async (value) => value as any);

      await service.updateEntityById(2, {
        ...storedEntity,
        contact: undefined,
      } as any);

      expect(repo.create).toHaveBeenCalledWith(
        expect.objectContaining({ contact: undefined }),
      );
    });
  });

  describe('deleteEntityById', () => {
    it('should delete the entity', async () => {
      await service.deleteEntityById(2);

      expect(repo.delete).toHaveBeenCalledWith(2);
    });
  });
});
