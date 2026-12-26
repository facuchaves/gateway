import { EntityService } from '../../src/entity/entity.service';
import { Test, TestingModule } from '@nestjs/testing';
import { DataSource } from 'typeorm';
import { GenericEntity } from '../../src/entity/entities/generic-entity.entity';
import { EntityDto } from '../../src/entity/dtos/entity.dto';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CacheModule } from '@nestjs/cache-manager';
import { GenericEntityRepository } from '../../src/entity/entity.repository';
import { EntityStatus } from '../../src/entity/entities/entity-status.enum';
import { buildCreateEntityDto } from '../helpers/entity.fixture';
import { STORAGE_ADAPTER } from '../../src/storage/storage.adapter';
import { createStorageAdapter } from '../../src/storage/storage.factory';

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
        CacheModule.register(),
      ],
      providers: [
        EntityService,
        GenericEntityRepository,
        {
          provide: STORAGE_ADAPTER,
          useFactory: createStorageAdapter,
        },
      ],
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

    it('should return a filtered paginated list', async () => {
      await service.createEntity(
        buildCreateEntityDto({
          name: 'Zeta filtrada',
          status: EntityStatus.DRAFT,
          active: false,
        }),
      );

      const listed = await service.listEntities({
        q: 'Zeta',
        status: EntityStatus.DRAFT,
        active: false,
        sort: 'name',
        order: 'ASC',
        page: 1,
        limit: 10,
      });

      expect(listed.total).toBeGreaterThanOrEqual(1);
      expect(listed.items[0].name).toContain('Zeta');
      expect(listed.page).toBe(1);
      expect(listed.limit).toBe(10);
    });

    it('should list with default pagination', async () => {
      const listed = await service.listEntities();

      expect(listed.page).toBe(1);
      expect(listed.limit).toBe(10);
      expect(listed.items.length).toBeGreaterThanOrEqual(1);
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
    it('should replace existing entity without body id', async () => {
      const created = await service.createEntity(buildCreateEntityDto());
      const replacement = buildCreateEntityDto({
        name: 'Pepe test editado',
        score: 12,
        status: EntityStatus.ARCHIVED,
      });

      const replaced = await service.replaceEntityById(
        created.id as number,
        replacement,
      );

      expect(replaced).toMatchObject({
        id: created.id,
        name: 'Pepe test editado',
        score: 12,
        status: EntityStatus.ARCHIVED,
      });
    });

    it('should throw exception replacing non-existing entity', async () => {
      await expect(
        service.replaceEntityById(-1, buildCreateEntityDto()),
      ).rejects.toThrow();
    });

    it('should patch a single field and reject an empty body', async () => {
      const created = await service.createEntity(buildCreateEntityDto());

      const patched = await service.patchEntityById(created.id as number, {
        active: false,
      });

      expect(patched.active).toBe(false);
      expect(patched.name).toBe(created.name);

      const contactPatched = await service.patchEntityById(
        created.id as number,
        {
          contact: { email: 'patch@example.com' },
        },
      );
      expect(contactPatched.contact.email).toBe('patch@example.com');
      expect(contactPatched.name).toBe(created.name);

      await expect(
        service.patchEntityById(created.id as number, {}),
      ).rejects.toThrow();
    });
  });

  describe('Image', () => {
    it('should upload and delete an image', async () => {
      const created = await service.createEntity(buildCreateEntityDto());
      const uploaded = await service.uploadEntityImage(created.id as number, {
        buffer: Buffer.from('fake-image'),
        mimetype: 'image/png',
        originalname: 'photo.png',
        size: 10,
      });

      expect(uploaded.imageUrl).toContain(`entities/${created.id}/`);

      const deleted = await service.deleteEntityImage(created.id as number);
      expect(deleted.imageUrl).toBeNull();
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
