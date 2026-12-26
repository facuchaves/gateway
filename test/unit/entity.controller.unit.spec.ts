import { Logger } from '@nestjs/common';
import { EntityController } from '../../src/entity/entity.controller';
import { EntityService } from '../../src/entity/entity.service';
import { EntityStatus } from '../../src/entity/entities/entity-status.enum';
import { buildCreateEntityDto } from '../helpers/entity.fixture';

describe('EntityController (unit)', () => {
  let controller: EntityController;
  let service: jest.Mocked<EntityService>;
  let logger: jest.Mocked<Logger>;

  const entity = {
    id: 2,
    name: 'B',
    score: 10,
    description: null,
    active: true,
    status: EntityStatus.DRAFT,
    dueDate: null,
    contact: { email: 'b@example.com', phone: null },
    imageUrl: null,
  };

  beforeEach(() => {
    service = {
      listEntities: jest.fn(),
      getEntityById: jest.fn(),
      createEntity: jest.fn(),
      replaceEntityById: jest.fn(),
      patchEntityById: jest.fn(),
      uploadEntityImage: jest.fn(),
      deleteEntityImage: jest.fn(),
      deleteEntityById: jest.fn(),
    } as unknown as jest.Mocked<EntityService>;
    logger = { log: jest.fn() } as unknown as jest.Mocked<Logger>;
    controller = new EntityController(service, logger);
  });

  it('should list entities with the query dto', async () => {
    const query = { page: 1, limit: 10 };
    const response = { items: [entity], total: 1, page: 1, limit: 10 };
    service.listEntities.mockResolvedValue(response);

    await expect(controller.getAllEntities(query)).resolves.toEqual(response);
    expect(service.listEntities).toHaveBeenCalledWith(query);
  });

  it('should return one entity by id', async () => {
    service.getEntityById.mockResolvedValue(entity);

    await expect(controller.getEntityById(2)).resolves.toEqual(entity);
    expect(service.getEntityById).toHaveBeenCalledWith(2);
  });

  it('should create an entity', async () => {
    const dto = buildCreateEntityDto();
    service.createEntity.mockResolvedValue(entity);

    await expect(controller.createEntity(dto)).resolves.toEqual(entity);
    expect(service.createEntity).toHaveBeenCalledWith(dto);
  });

  it('should replace an entity by path id', async () => {
    const dto = buildCreateEntityDto({ name: 'New' });
    service.replaceEntityById.mockResolvedValue({ ...entity, name: 'New' });

    await expect(controller.updateEntity(2, dto)).resolves.toMatchObject({
      name: 'New',
    });
    expect(service.replaceEntityById).toHaveBeenCalledWith(2, dto);
  });

  it('should patch an entity by path id', async () => {
    service.patchEntityById.mockResolvedValue({ ...entity, active: false });

    await expect(
      controller.patchEntity(2, { active: false }),
    ).resolves.toMatchObject({ active: false });
    expect(service.patchEntityById).toHaveBeenCalledWith(2, { active: false });
  });

  it('should upload and delete an image', async () => {
    const file = {
      buffer: Buffer.from('png'),
      mimetype: 'image/png',
      originalname: 'photo.png',
      size: 3,
    };
    service.uploadEntityImage.mockResolvedValue({
      ...entity,
      imageUrl: 'http://storage.local/entities/2/a.png',
    });
    service.deleteEntityImage.mockResolvedValue(entity);

    await expect(controller.uploadEntityImage(2, file)).resolves.toMatchObject({
      imageUrl: 'http://storage.local/entities/2/a.png',
    });
    await expect(controller.deleteEntityImage(2)).resolves.toEqual(entity);
  });

  it('should delete an entity', async () => {
    service.deleteEntityById.mockResolvedValue(undefined);

    await expect(controller.deleteEntity(2)).resolves.toBeUndefined();
    expect(service.deleteEntityById).toHaveBeenCalledWith(2);
  });

  it('should return the transformed pipe payload', async () => {
    const payload = { minAge: 18, maxAge: 21, isAdult: true };

    await expect(
      controller.validationAndTranformationPipe(payload),
    ).resolves.toEqual(payload);
  });

  it('should return the authenticated user', async () => {
    const user = { name: 'UserNameReq', roles: ['admin'] };

    await expect(controller.middleware(user)).resolves.toEqual(user);
  });

  it('should return ok from interceptor endpoints', async () => {
    await expect(controller.interceptor()).resolves.toBe('ok');
    await expect(controller.cookieAuth()).resolves.toBe('ok');
  });

  it('should count session visits', async () => {
    const session: Record<string, number> = {};

    await expect(controller.session(session)).resolves.toBe(1);
    await expect(controller.session(session)).resolves.toBe(2);
  });

  it('should return the cookie value', async () => {
    await expect(controller.cookie('token-1')).resolves.toBe('token-1');
  });

  it('should throw from the exception filter demo', async () => {
    await expect(controller.exceptionFilter()).rejects.toThrow('Error');
  });

  it('should write a log line', async () => {
    await controller.log();

    expect(logger.log).toHaveBeenCalledWith(
      'Doing something...',
      EntityController.name,
    );
  });
});
