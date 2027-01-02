import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Put,
  Query,
  Res,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { CacheInterceptor } from '@nestjs/cache-manager';
import {
  ApiBadRequestResponse,
  ApiBody,
  ApiConsumes,
  ApiCreatedResponse,
  ApiHeader,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';
import { Response } from 'express';
import { EntityService, UploadedImageFile } from './entity.service';
import { EntityDto } from './dtos/entity.dto';
import { CreateEntityRequestDto } from './dtos/create-entity-request.dto';
import { ReplaceEntityRequestDto } from './dtos/replace-entity-request.dto';
import { PatchEntityRequestDto } from './dtos/patch-entity-request.dto';
import {
  ListEntitiesDto,
  ListEntitiesResponseDto,
} from './dtos/list-entities.dto';
import { ApiErrorDto } from '../errors/api-error.dto';
import { malformedRequest } from '../errors/api-error';

const entityIdPipe = new ParseIntPipe({
  exceptionFactory: () => malformedRequest('Id must be a number'),
});

@ApiTags('resource')
@Controller('api/resource')
export class EntityController {
  constructor(private readonly service: EntityService) {}

  @Get()
  @UseInterceptors(CacheInterceptor)
  @ApiOkResponse({
    description: 'La lista fue consultada con exito.',
    type: ListEntitiesResponseDto,
  })
  @ApiUnprocessableEntityResponse({ type: ApiErrorDto })
  @ApiOperation({
    summary: 'Devuelve una lista paginada de entidades',
    description:
      'Acepta page, limit, q/search, status, active, sort y order. Si no hay entidades devuelve items vacio.',
  })
  async getAllEntities(
    @Query() query: ListEntitiesDto,
  ): Promise<ListEntitiesResponseDto> {
    return this.service.listEntities(query);
  }

  @Get(':resourceId')
  @UseInterceptors(CacheInterceptor)
  @ApiParam({
    name: 'resourceId',
    required: true,
    description: 'Id numerico de la entidad',
  })
  @ApiOkResponse({
    description: 'Devuelve la entidad filtrada por id.',
    type: EntityDto,
  })
  @ApiBadRequestResponse({ type: ApiErrorDto })
  @ApiNotFoundResponse({ type: ApiErrorDto })
  @ApiOperation({
    summary: 'Devuelve la entidad',
    description: 'Devuelve la entidad por id.',
  })
  async getEntityById(
    @Param('resourceId', entityIdPipe) entityId: number,
  ): Promise<EntityDto> {
    return this.service.getEntityById(entityId);
  }

  @Post()
  @ApiBody({ type: CreateEntityRequestDto })
  @ApiCreatedResponse({ type: EntityDto })
  @ApiHeader({
    name: 'Location',
    description: 'Ruta de la entidad creada.',
  })
  @ApiUnprocessableEntityResponse({ type: ApiErrorDto })
  @ApiBadRequestResponse({ type: ApiErrorDto })
  @ApiOperation({
    summary: 'Creacion de entidad',
    description: 'Crea una entidad. El header Location apunta al recurso nuevo.',
  })
  async createEntity(
    @Body() entityDto: CreateEntityRequestDto,
    @Res({ passthrough: true }) response: Response,
  ): Promise<EntityDto> {
    const entity = await this.service.createEntity(entityDto);
    response.setHeader('Location', `/api/resource/${entity.id}`);
    return entity;
  }

  @Put(':resourceId')
  @ApiParam({
    name: 'resourceId',
    required: true,
    description: 'Id numerico de la entidad',
  })
  @ApiBody({ type: ReplaceEntityRequestDto })
  @ApiOkResponse({ type: EntityDto })
  @ApiUnprocessableEntityResponse({ type: ApiErrorDto })
  @ApiBadRequestResponse({ type: ApiErrorDto })
  @ApiNotFoundResponse({ type: ApiErrorDto })
  @ApiOperation({
    summary: 'Reemplazo completo de entidad',
    description: 'Reemplaza la entidad. El id viaja solo en el path.',
  })
  async updateEntity(
    @Param('resourceId', entityIdPipe) entityId: number,
    @Body() entityDto: ReplaceEntityRequestDto,
  ): Promise<EntityDto> {
    return this.service.replaceEntityById(entityId, entityDto);
  }

  @Patch(':resourceId')
  @ApiParam({
    name: 'resourceId',
    required: true,
    description: 'Id numerico de la entidad',
  })
  @ApiBody({ type: PatchEntityRequestDto })
  @ApiOkResponse({ type: EntityDto })
  @ApiUnprocessableEntityResponse({ type: ApiErrorDto })
  @ApiBadRequestResponse({ type: ApiErrorDto })
  @ApiNotFoundResponse({ type: ApiErrorDto })
  @ApiOperation({
    summary: 'Edicion parcial de entidad',
    description:
      'Actualiza solo los campos enviados. El id viaja solo en el path. Un body vacio responde 422.',
  })
  async patchEntity(
    @Param('resourceId', entityIdPipe) entityId: number,
    @Body() entityDto: PatchEntityRequestDto,
  ): Promise<EntityDto> {
    return this.service.patchEntityById(entityId, entityDto);
  }

  @Post(':resourceId/image')
  @UseInterceptors(FileInterceptor('file'))
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: { type: 'string', format: 'binary' },
      },
    },
  })
  @ApiCreatedResponse({ type: EntityDto })
  @ApiUnprocessableEntityResponse({ type: ApiErrorDto })
  @ApiBadRequestResponse({ type: ApiErrorDto })
  @ApiNotFoundResponse({ type: ApiErrorDto })
  @ApiOperation({
    summary: 'Subir imagen de la entidad',
    description:
      'Recibe multipart/form-data con el campo file. El contenido tiene que ser jpeg, png o webp.',
  })
  async uploadEntityImage(
    @Param('resourceId', entityIdPipe) entityId: number,
    @UploadedFile() file: UploadedImageFile,
  ): Promise<EntityDto> {
    return this.service.uploadEntityImage(entityId, file);
  }

  @Delete(':resourceId/image')
  @ApiOkResponse({ type: EntityDto })
  @ApiBadRequestResponse({ type: ApiErrorDto })
  @ApiNotFoundResponse({ type: ApiErrorDto })
  @ApiOperation({
    summary: 'Borrar imagen de la entidad',
    description:
      'Elimina la imagen asociada y deja imageUrl en null. Si no habia imagen, responde igual.',
  })
  async deleteEntityImage(
    @Param('resourceId', entityIdPipe) entityId: number,
  ): Promise<EntityDto> {
    return this.service.deleteEntityImage(entityId);
  }

  @Delete(':resourceId')
  @ApiParam({
    name: 'resourceId',
    required: true,
    description: 'Id numerico de la entidad',
  })
  @ApiNoContentResponse({
    description: 'La entidad fue eliminada.',
  })
  @ApiBadRequestResponse({ type: ApiErrorDto })
  @ApiNotFoundResponse({ type: ApiErrorDto })
  @ApiOperation({
    summary: 'Eliminacion de entidad',
    description: 'Elimina la entidad. Si el id no existe responde 404.',
  })
  @HttpCode(204)
  async deleteEntity(
    @Param('resourceId', entityIdPipe) entityId: number,
  ): Promise<void> {
    return this.service.deleteEntityById(entityId);
  }
}
