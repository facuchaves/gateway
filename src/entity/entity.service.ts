import { Inject, Injectable } from '@nestjs/common';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';
import { GenericEntityRepository } from './entity.repository';
import { CreateEntityRequestDto } from './dtos/create-entity-request.dto';
import { ReplaceEntityRequestDto } from './dtos/replace-entity-request.dto';
import { PatchEntityRequestDto } from './dtos/patch-entity-request.dto';
import { EntityDto } from './dtos/entity.dto';
import {
  ListEntitiesDto,
  ListEntitiesResponseDto,
} from './dtos/list-entities.dto';
import { EntityMapper } from './entity.mapper';
import { GenericEntity } from './entities/generic-entity.entity';
import { STORAGE_ADAPTER, StorageAdapter } from '../storage/storage.adapter';
import {
  detectImageType,
  extensionForImageType,
} from '../storage/image-type';
import {
  ApiErrorCode,
  entityNotFound,
  validationFailed,
} from '../errors/api-error';

const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

export interface UploadedImageFile {
  buffer: Buffer;
  mimetype: string;
  originalname: string;
  size: number;
}

@Injectable()
export class EntityService {
  constructor(
    private readonly genericEntityRepository: GenericEntityRepository,
    @Inject(STORAGE_ADAPTER) private readonly storage: StorageAdapter,
    @Inject(CACHE_MANAGER) private readonly cacheManager: Cache,
  ) {}

  private async invalidateCache(): Promise<void> {
    await this.cacheManager.reset();
  }

  private map(entity: GenericEntity): EntityDto {
    return EntityMapper.toDto(entity, this.storage);
  }

  private async getExistingEntity(id: number): Promise<GenericEntity> {
    const entity = await this.genericEntityRepository.findOne(id);

    if (!entity) {
      throw entityNotFound(id);
    }

    return entity;
  }

  async getAllEntities(): Promise<EntityDto[]> {
    return EntityMapper.toDtoList(
      await this.genericEntityRepository.find(),
      this.storage,
    );
  }

  async listEntities(
    query: ListEntitiesDto = {},
  ): Promise<ListEntitiesResponseDto> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    const sort = query.sort ?? 'name';
    const order = (query.order ?? 'ASC').toUpperCase() as 'ASC' | 'DESC';
    const term = query.q ?? query.search;

    const qb = this.genericEntityRepository.createQueryBuilder('entity');

    if (term) {
      qb.andWhere('entity.name LIKE :term', { term: `%${term}%` });
    }
    if (query.status) {
      qb.andWhere('entity.status = :status', { status: query.status });
    }
    if (query.active !== undefined) {
      qb.andWhere('entity.active = :active', { active: query.active });
    }

    qb.orderBy(`entity.${sort}`, order)
      .skip((page - 1) * limit)
      .take(limit);

    const [entities, total] = await qb.getManyAndCount();

    return {
      items: EntityMapper.toDtoList(entities, this.storage),
      total,
      page,
      limit,
    };
  }

  async getEntityById(id: number): Promise<EntityDto> {
    return this.map(await this.getExistingEntity(id));
  }

  async createEntity(
    createEntityRequestDto: CreateEntityRequestDto,
  ): Promise<EntityDto> {
    const entity = this.genericEntityRepository.create(
      EntityMapper.toEntity(createEntityRequestDto),
    );
    const savedEntity = await this.genericEntityRepository.save(entity);
    await this.invalidateCache();
    return this.map(savedEntity);
  }

  async replaceEntityById(
    id: number,
    replaceEntityRequestDto: ReplaceEntityRequestDto,
  ): Promise<EntityDto> {
    const entity = await this.getExistingEntity(id);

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
    await this.invalidateCache();
    return this.map(savedEntity);
  }

  async patchEntityById(
    id: number,
    patchEntityRequestDto: PatchEntityRequestDto,
  ): Promise<EntityDto> {
    if (
      !patchEntityRequestDto ||
      Object.keys(patchEntityRequestDto).length === 0
    ) {
      throw validationFailed(
        'Patch body cannot be empty',
        ApiErrorCode.PATCH_BODY_EMPTY,
      );
    }

    const writableKeys = Object.keys(patchEntityRequestDto).filter(
      (key) => patchEntityRequestDto[key] !== undefined,
    );
    if (writableKeys.length === 0) {
      throw validationFailed(
        'Patch body cannot be empty',
        ApiErrorCode.PATCH_BODY_EMPTY,
      );
    }

    if (
      patchEntityRequestDto.contact &&
      patchEntityRequestDto.contact.email === undefined &&
      patchEntityRequestDto.contact.phone === undefined
    ) {
      throw validationFailed('contact must include email or phone');
    }

    const entity = await this.getExistingEntity(id);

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
        email: patchEntityRequestDto.contact.email ?? entity.contact.email,
        phone:
          patchEntityRequestDto.contact.phone !== undefined
            ? patchEntityRequestDto.contact.phone
            : entity.contact.phone,
      };
    }

    const savedEntity = await this.genericEntityRepository.save(entity);
    await this.invalidateCache();
    return this.map(savedEntity);
  }

  async uploadEntityImage(
    id: number,
    file: UploadedImageFile,
  ): Promise<EntityDto> {
    if (!file) {
      throw validationFailed(
        'Image file is required',
        ApiErrorCode.IMAGE_REQUIRED,
      );
    }
    if (!file.buffer?.length || file.size > MAX_IMAGE_BYTES) {
      throw validationFailed(
        'Invalid image size',
        ApiErrorCode.IMAGE_SIZE_INVALID,
      );
    }

    const detectedType = detectImageType(file.buffer);
    if (!detectedType) {
      throw validationFailed(
        'Unsupported image type',
        ApiErrorCode.IMAGE_TYPE_UNSUPPORTED,
      );
    }

    const entity = await this.getExistingEntity(id);
    const previousKey = entity.imageKey;
    const key = `entities/${id}/${Date.now()}.${extensionForImageType(
      detectedType,
    )}`;

    await this.storage.save(key, file.buffer, detectedType);

    try {
      entity.imageKey = key;
      const savedEntity = await this.genericEntityRepository.save(entity);
      if (previousKey) {
        await this.storage.delete(previousKey);
      }
      await this.invalidateCache();
      return this.map(savedEntity);
    } catch (error) {
      await this.storage.delete(key);
      throw error;
    }
  }

  async deleteEntityImage(id: number): Promise<EntityDto> {
    const entity = await this.getExistingEntity(id);

    if (entity.imageKey) {
      await this.storage.delete(entity.imageKey);
      entity.imageKey = null;
      await this.genericEntityRepository.save(entity);
      await this.invalidateCache();
    }

    return this.map(entity);
  }

  async deleteEntityById(id: number): Promise<void> {
    const entity = await this.getExistingEntity(id);
    if (entity.imageKey) {
      await this.storage.delete(entity.imageKey);
    }
    await this.genericEntityRepository.delete(id);
    await this.invalidateCache();
  }
}
