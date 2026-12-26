import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpException,
  Logger,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Put,
  Query,
  Session,
  SetMetadata,
  UploadedFile,
  UseFilters,
  UseGuards,
  UseInterceptors,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { CacheInterceptor } from '@nestjs/cache-manager';
import {
  ApiBadRequestResponse,
  ApiBody,
  ApiConsumes,
  ApiCookieAuth,
  ApiCreatedResponse,
  ApiHeader,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { EntityService } from './entity.service';
import { EntityDto } from './dtos/entity.dto';
import { FilterOutputDto } from './dtos/filter-output.dto';
import { FilterPipe } from '../pipes/filter.pipe';
import { FilterInputDto } from './dtos/filter-input.dto';
import { User } from '../decorators/user.decorator';
import { RolesGuard } from '../guards/roles.guard';
import { LoggingInterceptor } from '../interceptors/logging.interceptor';
import { Cookies } from '../decorators/cookie.decorator';
import { HttpExceptionFilter } from '../filters/http-exception.filter';
import { CreateEntityRequestDto } from './dtos/create-entity-request.dto';
import { ReplaceEntityRequestDto } from './dtos/replace-entity-request.dto';
import { PatchEntityRequestDto } from './dtos/patch-entity-request.dto';
import {
  ListEntitiesDto,
  ListEntitiesResponseDto,
} from './dtos/list-entities.dto';
import { UploadedImageFile } from './entity.service';

@ApiTags('resource')
@Controller('api/resource')
@UseInterceptors(CacheInterceptor)
export class EntityController {
  constructor(
    private readonly service: EntityService,
    private readonly logger: Logger,
  ) {}

  // private readonly logger = new Logger(EntityController.name);

  @UsePipes(new ValidationPipe({ transform: true }))
  @Get()
  @ApiOkResponse({
    description: 'La lista fue consultada con exito.',
    type: ListEntitiesResponseDto,
  })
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
  @ApiParam({
    name: 'resourceId',
    required: true,
    description: 'Entity id to search',
  })
  @ApiOkResponse({
    description: 'Devuelve un jugador filtrado por id.',
    type: EntityDto,
  })
  @ApiNotFoundResponse({
    description: 'Si no existe el usuario que se busco, lanzo un not found.',
  })
  @ApiOperation({
    summary: 'Devuelve la entidad',
    description: 'Devuelve la entidad',
  })
  async getEntityById(
    @Param('resourceId', ParseIntPipe) entityId: number,
  ): Promise<EntityDto> {
    return this.service.getEntityById(entityId);
  }

  @UsePipes(new ValidationPipe({ transform: true }))
  @Post()
  @ApiBody({ type: CreateEntityRequestDto })
  @ApiCreatedResponse({ type: EntityDto })
  @ApiBadRequestResponse({
    description: 'Si un parametro no cumple con la especificacion.',
  })
  @ApiOperation({
    summary: 'Creacion de entidad',
    description: 'Crea una entidad.',
  })
  async createEntity(
    @Body() entityDto: CreateEntityRequestDto,
  ): Promise<EntityDto> {
    return this.service.createEntity(entityDto);
  }

  @UsePipes(new ValidationPipe({ transform: true }))
  @Put(':resourceId')
  @ApiParam({
    name: 'resourceId',
    required: true,
    description: 'Entity id to update',
  })
  @ApiBody({ type: ReplaceEntityRequestDto })
  @ApiOkResponse({ type: EntityDto })
  @ApiBadRequestResponse({
    description: 'Si falta un campo obligatorio del reemplazo completo.',
  })
  @ApiNotFoundResponse({
    description: 'Si no existe la entidad con ese id.',
  })
  @ApiOperation({
    summary: 'Reemplazo completo de entidad',
    description: 'Reemplaza la entidad. El id viaja solo en el path.',
  })
  async updateEntity(
    @Param('resourceId', ParseIntPipe) entityId: number,
    @Body() entityDto: ReplaceEntityRequestDto,
  ): Promise<EntityDto> {
    return this.service.replaceEntityById(entityId, entityDto);
  }

  @UsePipes(new ValidationPipe({ transform: true }))
  @Patch(':resourceId')
  @ApiParam({
    name: 'resourceId',
    required: true,
    description: 'Entity id to patch',
  })
  @ApiBody({ type: PatchEntityRequestDto })
  @ApiOkResponse({ type: EntityDto })
  @ApiBadRequestResponse({
    description: 'Si el body esta vacio o un campo es invalido.',
  })
  @ApiNotFoundResponse({
    description: 'Si no existe la entidad con ese id.',
  })
  @ApiOperation({
    summary: 'Edicion parcial de entidad',
    description:
      'Actualiza solo los campos enviados. El id viaja solo en el path.',
  })
  async patchEntity(
    @Param('resourceId', ParseIntPipe) entityId: number,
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
  @ApiOkResponse({ type: EntityDto })
  @ApiBadRequestResponse({
    description:
      'Si falta el archivo, el tipo no es valido o supera el tamano.',
  })
  @ApiNotFoundResponse({
    description: 'Si no existe la entidad con ese id.',
  })
  @ApiOperation({
    summary: 'Subir imagen de la entidad',
    description:
      'Recibe multipart/form-data con el campo file. La respuesta trae imageUrl con la ruta real del archivo subido.',
  })
  async uploadEntityImage(
    @Param('resourceId', ParseIntPipe) entityId: number,
    @UploadedFile() file: UploadedImageFile,
  ): Promise<EntityDto> {
    return this.service.uploadEntityImage(entityId, file);
  }

  @Delete(':resourceId/image')
  @ApiOkResponse({ type: EntityDto })
  @ApiNotFoundResponse({
    description: 'Si no existe la entidad con ese id.',
  })
  @ApiOperation({
    summary: 'Borrar imagen de la entidad',
    description: 'Elimina la imagen asociada y deja imageUrl en null.',
  })
  async deleteEntityImage(
    @Param('resourceId', ParseIntPipe) entityId: number,
  ): Promise<EntityDto> {
    return this.service.deleteEntityImage(entityId);
  }

  @Delete(':resourceId')
  @ApiParam({
    name: 'resourceId',
    required: true,
    description: 'Entity id to delete',
  })
  @ApiNoContentResponse({
    description: 'No es necesario devolver informacion.',
  })
  @ApiOperation({
    summary: 'Eliminacion de entidad',
    description: 'Elimina un entidad.',
  })
  @HttpCode(204)
  async deleteEntity(
    @Param('resourceId', ParseIntPipe) entityId: number,
  ): Promise<void> {
    return this.service.deleteEntityById(entityId);
  }

  @UsePipes(new ValidationPipe({ transform: false }))
  @UsePipes(new FilterPipe())
  @Post('pipe')
  @ApiOkResponse({
    description: 'Devuelve la transformacion hecha por el pipe.',
    type: FilterOutputDto,
  })
  @ApiCreatedResponse()
  @ApiBadRequestResponse({
    description: 'Si un parametro no cumple con la especificacion.',
  })
  @ApiOperation({
    summary: 'Uso de pipe de nestjs.',
    description: 'Se usa un custom pipe para validar y transformar.',
  })
  @ApiBody({ type: FilterInputDto })
  async validationAndTranformationPipe(
    @Body() filterOutputDto: FilterOutputDto,
  ) {
    return filterOutputDto;
  }

  @ApiHeader({
    name: 'token',
    description: 'Informacion del usuario logeado',
    required: true,
    schema: {
      default: '{ "name": "UserNameReq" , "roles": ["admin"] }',
    },
  })
  @Post('middleware')
  @ApiOkResponse({
    description: 'Devuelve informacion procesada por un middleware.',
  })
  @ApiBadRequestResponse({
    description: 'Si un parametro no cumple con la especificacion.',
  })
  @ApiOperation({
    summary: 'Uso de middleware de nestjs.',
    description:
      'Mediante un middleware se extrae informacion y se la anexa al request para lugo ser utilizada.',
  })
  @UseGuards(RolesGuard)
  @SetMetadata('roles', ['admin'])
  async middleware(@User() user) {
    return user;
  }

  @Post('interceptor')
  @ApiOkResponse({
    description: 'Devuelve ok.',
  })
  @UseInterceptors(LoggingInterceptor)
  async interceptor() {
    return 'ok';
  }

  @ApiCookieAuth()
  @Post('cookieAuth')
  @ApiOkResponse({
    description: 'Devuelve ok.',
  })
  @UseInterceptors(LoggingInterceptor)
  async cookieAuth() {
    return 'ok';
  }

  @Post('session')
  @ApiOkResponse({
    description: 'Devuelve ok.',
  })
  async session(@Session() session: Record<string, any>) {
    session.visits = session.visits ? session.visits + 1 : 1;
    return session.visits;
  }

  @ApiCookieAuth()
  @Post('cookie')
  @ApiOkResponse({
    description: 'Devuelve ok.',
  })
  async cookie(@Cookies('x-token') XTokenCookie: string) {
    return XTokenCookie;
  }

  @UseFilters(new HttpExceptionFilter())
  @Post('exceptionFilter')
  @ApiOkResponse({
    description: 'Manejo de excepciones.',
  })
  async exceptionFilter() {
    throw new HttpException('Error', 500);
  }

  @Post('log')
  @ApiOkResponse({
    description: 'Usa el logger.',
  })
  async log() {
    this.logger.log('Doing something...', EntityController.name);
  }
}
