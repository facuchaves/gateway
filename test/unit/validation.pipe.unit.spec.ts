import { ValidationError } from '@nestjs/common';
import {
  createValidationPipe,
  flattenValidationErrors,
} from '../../src/validation/create-validation.pipe';
import { CreateEntityRequestDto } from '../../src/entity/dtos/create-entity-request.dto';

describe('flattenValidationErrors (unit)', () => {
  it('should flatten nested constraint messages', () => {
    const errors: ValidationError[] = [
      {
        property: 'contact',
        children: [
          {
            property: 'email',
            constraints: { isEmail: 'email must be an email' },
            children: [],
          },
        ],
      },
    ];

    expect(flattenValidationErrors(errors)).toEqual([
      'contact.email email must be an email',
    ]);
  });

  it('should keep a constraint that already includes the path', () => {
    const errors: ValidationError[] = [
      {
        property: 'name',
        constraints: { isString: 'name must be a string' },
        children: [],
      },
    ];

    expect(flattenValidationErrors(errors)).toEqual(['name must be a string']);
  });

  it('should create the global validation pipe', () => {
    expect(createValidationPipe()).toBeDefined();
  });

  it('should turn validation errors into VALIDATION_FAILED', async () => {
    await expect(
      createValidationPipe().transform(
        {},
        { type: 'body', metatype: CreateEntityRequestDto },
      ),
    ).rejects.toMatchObject({
      response: {
        statusCode: 422,
        code: 'VALIDATION_FAILED',
      },
    });
  });
});
