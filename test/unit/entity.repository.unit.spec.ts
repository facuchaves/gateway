import { Repository } from 'typeorm';
import { GenericEntityRepository } from '../../src/entity/entity.repository';
import { GenericEntity } from '../../src/entity/entities/generic-entity.entity';
import { EntityStatus } from '../../src/entity/entities/entity-status.enum';

describe('GenericEntityRepository (unit)', () => {
  let repository: GenericEntityRepository;
  let ormRepository: jest.Mocked<Repository<GenericEntity>>;

  const entity = {
    id: 2,
    name: 'B',
    score: 10,
    description: null,
    active: true,
    status: EntityStatus.DRAFT,
    dueDate: null,
    contact: { email: 'b@example.com', phone: null },
    imageKey: null,
  } as GenericEntity;

  beforeEach(() => {
    ormRepository = {
      find: jest.fn(),
      createQueryBuilder: jest.fn(),
      findOne: jest.fn(),
      create: jest.fn(),
      save: jest.fn(),
      delete: jest.fn(),
      preload: jest.fn(),
    } as unknown as jest.Mocked<Repository<GenericEntity>>;

    repository = new GenericEntityRepository(ormRepository);
  });

  it('should find all entities', async () => {
    ormRepository.find.mockResolvedValue([entity]);

    await expect(repository.find()).resolves.toEqual([entity]);
  });

  it('should create a query builder with the given alias', () => {
    const qb = { alias: 'entity' };
    ormRepository.createQueryBuilder.mockReturnValue(qb as any);

    expect(repository.createQueryBuilder('entity')).toBe(qb);
    expect(ormRepository.createQueryBuilder).toHaveBeenCalledWith('entity');
  });

  it('should find one entity by id', async () => {
    ormRepository.findOne.mockResolvedValue(entity);

    await expect(repository.findOne(2)).resolves.toEqual(entity);
    expect(ormRepository.findOne).toHaveBeenCalledWith({ where: { id: 2 } });
  });

  it('should create, save, delete and preload', async () => {
    ormRepository.create.mockReturnValue(entity);
    ormRepository.save.mockResolvedValue(entity);
    ormRepository.delete.mockResolvedValue({ affected: 1 } as any);
    ormRepository.preload.mockResolvedValue(entity);

    expect(repository.create({ name: 'B' })).toEqual(entity);
    await expect(repository.save(entity)).resolves.toEqual(entity);
    await expect(repository.delete(2)).resolves.toEqual({ affected: 1 });
    await expect(repository.preload({ id: 2 })).resolves.toEqual(entity);
  });
});
