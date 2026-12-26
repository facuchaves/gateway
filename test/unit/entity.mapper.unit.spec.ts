import { EntityMapper } from '../../src/entity/entity.mapper';
import { EntityStatus } from '../../src/entity/entities/entity-status.enum';
import { GenericEntity } from '../../src/entity/entities/generic-entity.entity';

describe('EntityMapper (unit)', () => {
  const entity = {
    id: 1,
    name: 'A',
    score: 10,
    description: undefined,
    active: 1,
    status: EntityStatus.ACTIVE,
    dueDate: new Date('2026-12-31T00:00:00.000Z'),
    contact: { email: 'a@example.com' },
  } as unknown as GenericEntity;

  it('should normalize dates and nullables', () => {
    expect(EntityMapper.toDto(entity)).toMatchObject({
      description: null,
      active: true,
      dueDate: '2026-12-31',
      contact: { email: 'a@example.com', phone: null },
    });
  });

  it('should keep a date-only string and a null date', () => {
    expect(
      EntityMapper.toDto({ ...entity, dueDate: '2026-01-15' }).dueDate,
    ).toBe('2026-01-15');
    expect(EntityMapper.toDto({ ...entity, dueDate: null }).dueDate).toBeNull();
  });

  it('should map a list and normalize create phone', () => {
    expect(EntityMapper.toDtoList([entity])).toHaveLength(1);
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
