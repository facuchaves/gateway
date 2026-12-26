import { EntityMapper } from '../../src/entity/entity.mapper';
import { EntityStatus } from '../../src/entity/entities/entity-status.enum';
import { GenericEntity } from '../../src/entity/entities/generic-entity.entity';

describe('EntityMapper (unit)', () => {
  const storage = {
    save: jest.fn(),
    delete: jest.fn(),
    getUrl: jest.fn((key: string) => `http://storage.local/${key}`),
  };

  const entity = {
    id: 1,
    name: 'A',
    score: 10,
    description: undefined,
    active: 1,
    status: EntityStatus.ACTIVE,
    dueDate: new Date('2026-12-31T00:00:00.000Z'),
    contact: { email: 'a@example.com' },
    imageKey: 'entities/1/a.png',
  } as unknown as GenericEntity;

  it('should normalize dates, nullables and image urls', () => {
    const dto = EntityMapper.toDto(entity, storage);

    expect(dto).toMatchObject({
      description: null,
      active: true,
      dueDate: '2026-12-31',
      contact: { email: 'a@example.com', phone: null },
      imageUrl: 'http://storage.local/entities/1/a.png',
    });
  });

  it('should return a null image when there is no key or storage', () => {
    expect(
      EntityMapper.toDto({ ...entity, imageKey: null, dueDate: null }, storage)
        .imageUrl,
    ).toBeNull();
    expect(EntityMapper.toDto(entity).imageUrl).toBeNull();
  });

  it('should keep a date-only string', () => {
    expect(
      EntityMapper.toDto({ ...entity, dueDate: '2026-01-15' }, storage).dueDate,
    ).toBe('2026-01-15');
  });

  it('should map a list and normalize create phone', () => {
    expect(EntityMapper.toDtoList([entity], storage)).toHaveLength(1);
    expect(
      EntityMapper.toEntity({
        name: 'A',
        score: 1,
        active: true,
        status: EntityStatus.DRAFT,
        contact: { email: 'a@example.com' },
      }).contact,
    ).toEqual({ email: 'a@example.com', phone: null });
  });
});
