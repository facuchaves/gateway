import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { GenericEntityRepository } from './entity.repository';
import { CreateEntityRequestDto } from './dtos/create-entity-request.dto';
import { ReplaceEntityRequestDto } from './dtos/replace-entity-request.dto';
import { PatchEntityRequestDto } from './dtos/patch-entity-request.dto';
import { EntityDto } from './dtos/entity.dto';
import { EntityMapper } from './entity.mapper';


@Injectable()
export class EntityService {
  constructor(
    private readonly genericEntityRepository: GenericEntityRepository,
  ) {}

  async getAllEntities(): Promise<EntityDto[]> {
    return EntityMapper.toDtoList(await this.genericEntityRepository.find());
  }

  async getEntityById(id: number): Promise<EntityDto> {
    const entity = await this.genericEntityRepository.findOne(id);

    if (!entity) {
      throw new NotFoundException(`Entity with id ${id} not found`);
    }

    return EntityMapper.toDto(entity);
  }

  async createEntity(
    createEntityRequestDto: CreateEntityRequestDto,
  ): Promise<EntityDto> {
    const entity = this.genericEntityRepository.create(
      EntityMapper.toEntity(createEntityRequestDto),
    );
    const savedEntity = await this.genericEntityRepository.save(entity);
    return EntityMapper.toDto(savedEntity);
  }

  async replaceEntityById(
    id: number,
    replaceEntityRequestDto: ReplaceEntityRequestDto,
  ): Promise<EntityDto> {
    const entity = await this.genericEntityRepository.findOne(id);

    if (!entity) {
      throw new NotFoundException(`Entity with id ${id} not found`);
    }

    entity.name = replaceEntityRequestDto.name;
    entity.score = replaceEntityRequestDto.score;
    entity.description = replaceEntityRequestDto.description ?? null;
    entity.active = replaceEntityRequestDto.active;
    entity.status = replaceEntityRequestDto.status;
    entity.dueDate = replaceEntityRequestDto.dueDate ?? null;
    entity.contact = {
      email: replaceEntityRequestDto.contact.email,
      phone: replaceEntityRequestDto.contact.phone ?? null,
    };

    const savedEntity = await this.genericEntityRepository.save(entity);
    return EntityMapper.toDto(savedEntity);
  }

  async patchEntityById(
    id: number,
    patchEntityRequestDto: PatchEntityRequestDto,
  ): Promise<EntityDto> {
    if (!patchEntityRequestDto || Object.keys(patchEntityRequestDto).length === 0) {
      throw new BadRequestException('Patch body cannot be empty');
    }

    const writableKeys = Object.keys(patchEntityRequestDto).filter(
      (key) => patchEntityRequestDto[key] !== undefined,
    );
    if (writableKeys.length === 0) {
      throw new BadRequestException('Patch body cannot be empty');
    }

    const entity = await this.genericEntityRepository.findOne(id);

    if (!entity) {
      throw new NotFoundException(`Entity with id ${id} not found`);
    }

    if (patchEntityRequestDto.name !== undefined) {
      entity.name = patchEntityRequestDto.name;
    }
    if (patchEntityRequestDto.score !== undefined) {
      entity.score = patchEntityRequestDto.score;
    }
    if (patchEntityRequestDto.description !== undefined) {
      entity.description = patchEntityRequestDto.description;
    }
    if (patchEntityRequestDto.active !== undefined) {
      entity.active = patchEntityRequestDto.active;
    }
    if (patchEntityRequestDto.status !== undefined) {
      entity.status = patchEntityRequestDto.status;
    }
    if (patchEntityRequestDto.dueDate !== undefined) {
      entity.dueDate = patchEntityRequestDto.dueDate;
    }
    if (patchEntityRequestDto.contact !== undefined) {
      entity.contact = {
        email:
          patchEntityRequestDto.contact.email ?? entity.contact.email,
        phone:
          patchEntityRequestDto.contact.phone !== undefined
            ? patchEntityRequestDto.contact.phone
            : entity.contact.phone,
      };
    }

    const savedEntity = await this.genericEntityRepository.save(entity);
    return EntityMapper.toDto(savedEntity);
  }

  async deleteEntityById(id: number): Promise<void> {
    await this.genericEntityRepository.delete(id);
  }
}
