import { HttpException, HttpStatus } from '@nestjs/common';

export const ApiErrorCode = {
  MALFORMED_REQUEST: 'MALFORMED_REQUEST',
  VALIDATION_FAILED: 'VALIDATION_FAILED',
  PATCH_BODY_EMPTY: 'PATCH_BODY_EMPTY',
  IMAGE_REQUIRED: 'IMAGE_REQUIRED',
  IMAGE_TYPE_UNSUPPORTED: 'IMAGE_TYPE_UNSUPPORTED',
  IMAGE_SIZE_INVALID: 'IMAGE_SIZE_INVALID',
  ENTITY_NOT_FOUND: 'ENTITY_NOT_FOUND',
  INTERNAL_ERROR: 'INTERNAL_ERROR',
} as const;

export type ApiErrorCode = (typeof ApiErrorCode)[keyof typeof ApiErrorCode];

export type ApiErrorBody = {
  statusCode: number;
  code: ApiErrorCode | string;
  message: string | string[];
};

export class ApiException extends HttpException {
  constructor(
    statusCode: number,
    code: ApiErrorCode,
    message: string | string[],
  ) {
    super({ statusCode, code, message }, statusCode);
  }
}

export function malformedRequest(
  message: string | string[] = 'Malformed request',
): ApiException {
  return new ApiException(
    HttpStatus.BAD_REQUEST,
    ApiErrorCode.MALFORMED_REQUEST,
    message,
  );
}

export function validationFailed(
  message: string | string[],
  code: ApiErrorCode = ApiErrorCode.VALIDATION_FAILED,
): ApiException {
  return new ApiException(HttpStatus.UNPROCESSABLE_ENTITY, code, message);
}

export function entityNotFound(id: number): ApiException {
  return new ApiException(
    HttpStatus.NOT_FOUND,
    ApiErrorCode.ENTITY_NOT_FOUND,
    `Entity with id ${id} not found`,
  );
}

export function defaultCodeForStatus(statusCode: number): ApiErrorCode {
  if (statusCode === HttpStatus.BAD_REQUEST) {
    return ApiErrorCode.MALFORMED_REQUEST;
  }
  if (statusCode === HttpStatus.UNPROCESSABLE_ENTITY) {
    return ApiErrorCode.VALIDATION_FAILED;
  }
  if (statusCode === HttpStatus.NOT_FOUND) {
    return ApiErrorCode.ENTITY_NOT_FOUND;
  }
  return ApiErrorCode.INTERNAL_ERROR;
}
