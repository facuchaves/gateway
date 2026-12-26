import { EntityMapper } from '../../src/entity/entity.mapper';
import { GenericEntity } from '../../src/entity/entities/generic-entity.entity';

describe('EntityMapper (unit)', () => {
  const entity = { id: 1, name: 'A', score: 10 } as GenericEntity;

  it('should copy the entity into the response dto', () => {
    expect(EntityMapper.toDto(entity)).toEqual(entity);
    expect(EntityMapper.toDtoList([entity])).toEqual([entity]);
  });

  it('should copy the create dto into a partial entity', () => {
    expect(EntityMapper.toEntity({ name: 'A', score: 10 })).toEqual({
      name: 'A',
      score: 10,
    });
  });
});
