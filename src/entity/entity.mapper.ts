import { GenericEntity } from './entities/generic-entity.entity';
import { EntityDto } from './dtos/entity.dto';
import { CreateEntityRequestDto } from './dtos/create-entity-request.dto';
import { StorageAdapter } from '../storage/storage.adapter';

function toDateOnly(value: string | Date | null | undefined): string | null {
  if (!value) {
    return null;
  }
  if (value instanceof Date) {
    return value.toISOString().slice(0, 10);
  }
  return String(value).slice(0, 10);
}

export class EntityMapper {
  static toDto(entity: GenericEntity, storage?: StorageAdapter): EntityDto {
    return {
      id: entity.id,
      name: entity.name,
      score: entity.score,
      description: entity.description ?? null,
      active: Boolean(entity.active),
      status: entity.status,
      dueDate: toDateOnly(entity.dueDate),
      contact: {
        email: entity.contact?.email,
        phone: entity.contact?.phone ?? null,
      },
      imageUrl:
        entity.imageKey && storage ? storage.getUrl(entity.imageKey) : null,
    };
  }

  static toDtoList(
    entities: GenericEntity[],
    storage?: StorageAdapter,
  ): EntityDto[] {
    return entities.map((entity) => EntityMapper.toDto(entity, storage));
  }

  static toEntity(dto: CreateEntityRequestDto): Partial<GenericEntity> {
    return {
      ...dto,
      contact: {
        email: dto.contact.email,
        phone: dto.contact.phone ?? null,
      },
    };
  }
}
