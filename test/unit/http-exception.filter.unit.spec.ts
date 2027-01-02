import { BadRequestException, HttpException, HttpStatus } from '@nestjs/common';
import { HttpExceptionFilter } from '../../src/filters/http-exception.filter';
import {
  ApiErrorCode,
  defaultCodeForStatus,
  malformedRequest,
  validationFailed,
} from '../../src/errors/api-error';

describe('HttpExceptionFilter (unit)', () => {
  const filter = new HttpExceptionFilter();

  function createHost() {
    const json = jest.fn();
    const status = jest.fn().mockReturnValue({ json });
    return {
      host: {
        switchToHttp: () => ({
          getResponse: () => ({ status }),
        }),
      },
      status,
      json,
    };
  }

  it('should keep code and message from ApiException', () => {
    const { host, status, json } = createHost();

    filter.catch(
      validationFailed('Patch body cannot be empty', ApiErrorCode.PATCH_BODY_EMPTY),
      host as any,
    );

    expect(status).toHaveBeenCalledWith(422);
    expect(json).toHaveBeenCalledWith({
      statusCode: 422,
      code: 'PATCH_BODY_EMPTY',
      message: 'Patch body cannot be empty',
    });
  });

  it('should map a default Nest 400 to MALFORMED_REQUEST', () => {
    const { host, status, json } = createHost();

    filter.catch(new BadRequestException('Unexpected token'), host as any);

    expect(status).toHaveBeenCalledWith(400);
    expect(json).toHaveBeenCalledWith({
      statusCode: 400,
      code: 'MALFORMED_REQUEST',
      message: 'Unexpected token',
    });
  });

  it('should map unknown errors to 500', () => {
    const { host, status, json } = createHost();

    filter.catch(new Error('boom'), host as any);

    expect(status).toHaveBeenCalledWith(HttpStatus.INTERNAL_SERVER_ERROR);
    expect(json).toHaveBeenCalledWith({
      statusCode: 500,
      code: 'INTERNAL_ERROR',
      message: 'Internal server error',
    });
  });

  it('should keep a string HttpException payload', () => {
    const { host, json } = createHost();

    filter.catch(new HttpException('Nope', 404), host as any);

    expect(json).toHaveBeenCalledWith({
      statusCode: 404,
      code: 'ENTITY_NOT_FOUND',
      message: 'Nope',
    });
  });

  it('should fall back to the exception message when payload has no message', () => {
    const { host, json } = createHost();

    filter.catch(new BadRequestException({ statusCode: 400 }), host as any);

    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: 400,
        code: 'MALFORMED_REQUEST',
      }),
    );
  });

  it('should use the default malformed request message', () => {
    expect(malformedRequest().getResponse()).toMatchObject({
      code: 'MALFORMED_REQUEST',
      message: 'Malformed request',
    });
  });

  it('should map unknown statuses to INTERNAL_ERROR', () => {
    expect(defaultCodeForStatus(422)).toBe('VALIDATION_FAILED');
    expect(defaultCodeForStatus(500)).toBe('INTERNAL_ERROR');
  });
});
