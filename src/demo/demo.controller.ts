import {
  Body,
  Controller,
  HttpException,
  Logger,
  Post,
  Session,
  SetMetadata,
  UseFilters,
  UseGuards,
  UseInterceptors,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBody,
  ApiCookieAuth,
  ApiCreatedResponse,
  ApiHeader,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { FilterOutputDto } from '../entity/dtos/filter-output.dto';
import { FilterPipe } from '../pipes/filter.pipe';
import { FilterInputDto } from '../entity/dtos/filter-input.dto';
import { User } from '../decorators/user.decorator';
import { RolesGuard } from '../guards/roles.guard';
import { LoggingInterceptor } from '../interceptors/logging.interceptor';
import { Cookies } from '../decorators/cookie.decorator';
import { HttpExceptionFilter } from '../filters/http-exception.filter';

@ApiTags('demo')
@Controller('api/demo')
export class DemoController {
  constructor(private readonly logger: Logger) {}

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
  @ApiOperation({
    summary: 'Uso de middleware de nestjs.',
  })
  @UseGuards(RolesGuard)
  @SetMetadata('roles', ['admin'])
  async middleware(@User() user) {
    return user;
  }

  @Post('interceptor')
  @ApiOkResponse({ description: 'Devuelve ok.' })
  @UseInterceptors(LoggingInterceptor)
  async interceptor() {
    return 'ok';
  }

  @ApiCookieAuth()
  @Post('cookieAuth')
  @ApiOkResponse({ description: 'Devuelve ok.' })
  @UseInterceptors(LoggingInterceptor)
  async cookieAuth() {
    return 'ok';
  }

  @Post('session')
  @ApiOkResponse({ description: 'Devuelve ok.' })
  async session(@Session() session: Record<string, any>) {
    session.visits = session.visits ? session.visits + 1 : 1;
    return session.visits;
  }

  @ApiCookieAuth()
  @Post('cookie')
  @ApiOkResponse({ description: 'Devuelve ok.' })
  async cookie(@Cookies('x-token') XTokenCookie: string) {
    return XTokenCookie;
  }

  @UseFilters(new HttpExceptionFilter())
  @Post('exceptionFilter')
  @ApiOkResponse({ description: 'Manejo de excepciones.' })
  async exceptionFilter() {
    throw new HttpException('Error', 500);
  }

  @Post('log')
  @ApiOkResponse({ description: 'Usa el logger.' })
  async log() {
    this.logger.log('Doing something...', DemoController.name);
  }
}
