import { EntityService } from '../../src/entity/entity.service';
import { Test, TestingModule } from '@nestjs/testing';
import { DataSource } from 'typeorm';
import { GenericEntity } from '../../src/entity/entities/generic-entity.entity';
import { EntityDto } from '../../src/entity/dtos/entity.dto';
import { TypeOrmModule } from '@nestjs/typeorm';
import { GenericEntityRepository } from '../../src/entity/entity.repository';
import { EntityStatus } from '../../src/entity/entities/entity-status.enum';
import { buildCreateEntityDto } from '../helpers/entity.fixture';

describe('Entity Service(Integration)', () => {
  let service: EntityService;
  let repository: GenericEntityRepository;
  let loadedEntity: EntityDto;
  let moduleRef: TestingModule;

  beforeAll(async () => {
    moduleRef = await Test.createTestingModule({
      imports: [
        TypeOrmModule.forRoot({
          type: 'better-sqlite3',
          database: ':memory:',
          entities: [GenericEntity],
          synchronize: true,
          logging: false,
        }),
        TypeOrmModule.forFeature([GenericEntity]),
      ],
      providers: [EntityService, GenericEntityRepository],
    }).compile();

    service = moduleRef.get<EntityService>(EntityService);
    repository = moduleRef.get<GenericEntityRepository>(
      GenericEntityRepository,
    );

    loadedEntity = await service.createEntity(
      buildCreateEntityDto({
        name: 'Pre-Loaded Entity Name',
        score: 10,
      }),
    );
  });

  afterAll(async () => {
    await moduleRef.close();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('Query', () => {
    it('should return specific entity', async () => {
      expect(await service.getEntityById(loadedEntity.id as number)).toEqual(
        loadedEntity,
      );
    });

    it('should throw exception when entity doesnt exist', async () => {
      await expect(service.getEntityById(-1)).rejects.toThrow();
    });

    it('should return list of entities', async () => {
      const allEntites = await service.getAllEntities();

      expect(allEntites).toHaveLength(1);
      expect(allEntites[0]).toEqual(loadedEntity);
    });
  });

  describe('Create', () => {
    it('should create new entity with the full model', async () => {
      const entity = buildCreateEntityDto();
      const created = await service.createEntity(entity);
      const fetched = await service.getEntityById(created.id as number);

      expect(fetched).toEqual(created);
      expect(created).toMatchObject({
        name: entity.name,
        score: entity.score,
        active: true,
        status: EntityStatus.ACTIVE,
        dueDate: '2026-12-31',
      });
    });
  });

  describe('Update', () => {
    it('should update existing entity', async () => {
      const created = await service.createEntity(buildCreateEntityDto());

      await service.updateEntityById(created.id as number, {
        ...created,
        name: 'Pepe test editado',
      });

      const updatedEntity = await service.getEntityById(created.id as number);
      expect(updatedEntity.name).toEqual('Pepe test editado');
    });

    it('should throw exception updating non-existing entity', async () => {
      await expect(
        service.updateEntityById(-1, buildCreateEntityDto() as EntityDto),
      ).rejects.toThrow();
    });
  });

  describe('Delete', () => {
    it('should delete from database entity', async () => {
      const created = await service.createEntity(buildCreateEntityDto());
      await service.deleteEntityById(created.id as number);
      const res = await repository.findOne(created.id as number);
      expect(res).toBeNull();
    });
  });
});
