import {
  HttpStatus,
  UnprocessableEntityException,
  ValidationError,
  ValidationPipe,
} from '@nestjs/common';
import { ApiErrorCode, ApiException } from '../errors/api-error';

export function flattenValidationErrors(
  errors: ValidationError[],
  parentPath = '',
): string[] {
  return errors.flatMap((error) => {
    const path = parentPath
      ? `${parentPath}.${error.property}`
      : error.property;
    const current = error.constraints
      ? Object.values(error.constraints).map((message) =>
          message.startsWith(path) ? message : `${path} ${message}`,
        )
      : [];
    const children = error.children?.length
      ? flattenValidationErrors(error.children, path)
      : [];
    return [...current, ...children];
  });
}

export function createValidationPipe(): ValidationPipe {
  return new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
    errorHttpStatusCode: HttpStatus.UNPROCESSABLE_ENTITY,
    exceptionFactory: (errors: ValidationError[]) =>
      new ApiException(
        HttpStatus.UNPROCESSABLE_ENTITY,
        ApiErrorCode.VALIDATION_FAILED,
        flattenValidationErrors(errors),
      ) as unknown as UnprocessableEntityException,
  });
}
