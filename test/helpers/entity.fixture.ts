import { CreateEntityRequestDto } from '../../src/entity/dtos/create-entity-request.dto';
import { EntityStatus } from '../../src/entity/entities/entity-status.enum';

export function buildCreateEntityDto(
  overrides: Partial<CreateEntityRequestDto> = {},
): CreateEntityRequestDto {
  return {
    name: 'Pepe test',
    score: 58,
    description: 'Una entidad de prueba',
    active: true,
    status: EntityStatus.ACTIVE,
    dueDate: '2026-12-31',
    contact: {
      email: 'pepe@example.com',
      phone: '11111111',
    },
    ...overrides,
  };
}
