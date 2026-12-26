import { ExecutionContext } from '@nestjs/common';
import { ROUTE_ARGS_METADATA } from '@nestjs/common/constants';
import { Cookies } from '../../src/decorators/cookie.decorator';
import { User } from '../../src/decorators/user.decorator';

function getParamDecoratorFactory(
  decorator: (data?: string) => ParameterDecorator,
) {
  class TestDecorator {
    public test(@decorator() _value: unknown) {}
  }

  const metadata = Reflect.getMetadata(
    ROUTE_ARGS_METADATA,
    TestDecorator,
    'test',
  );
  return metadata[Object.keys(metadata)[0]].factory;
}

function createContext(request: Record<string, unknown>): ExecutionContext {
  return {
    switchToHttp: () => ({
      getRequest: () => request,
    }),
  } as ExecutionContext;
}

describe('Param decorators (unit)', () => {
  describe('Cookies', () => {
    const factory = getParamDecoratorFactory(Cookies);

    it('should return one cookie when a name is provided', () => {
      const context = createContext({ cookies: { 'x-token': 'abc' } });

      expect(factory('x-token', context)).toBe('abc');
    });

    it('should return all cookies when no name is provided', () => {
      const cookies = { 'x-token': 'abc' };
      const context = createContext({ cookies });

      expect(factory(undefined, context)).toEqual(cookies);
    });

    it('should return undefined when cookies are missing', () => {
      const context = createContext({});

      expect(factory('x-token', context)).toBeUndefined();
    });
  });

  describe('User', () => {
    const factory = getParamDecoratorFactory(User);

    it('should return one user field when a name is provided', () => {
      const context = createContext({
        user: { name: 'UserNameReq', roles: ['admin'] },
      });

      expect(factory('name', context)).toBe('UserNameReq');
    });

    it('should return the whole user when no name is provided', () => {
      const user = { name: 'UserNameReq' };
      const context = createContext({ user });

      expect(factory(undefined, context)).toEqual(user);
    });

    it('should return undefined when the user is missing', () => {
      const context = createContext({});

      expect(factory('name', context)).toBeUndefined();
    });
  });
});
