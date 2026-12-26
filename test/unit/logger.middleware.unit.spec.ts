import { Logger } from '@nestjs/common';
import { LoggerMiddleware } from '../../src/middlewares/logger.middleware';
import { NextFunction, Request, Response } from 'express';

describe('Logger middleware (unit)', () => {
  it('should log the request when the response finishes', () => {
    const logSpy = jest.spyOn(Logger.prototype, 'log').mockImplementation();
    const middleware = new LoggerMiddleware();
    const finishHandlers: Array<() => void> = [];
    const request = {
      ip: '127.0.0.1',
      method: 'GET',
      originalUrl: '/api/resource',
      get: jest.fn().mockReturnValue('jest'),
    } as unknown as Request;
    const response = {
      statusCode: 200,
      get: jest.fn().mockReturnValue('12'),
      on: jest.fn((event: string, handler: () => void) => {
        if (event === 'finish') {
          finishHandlers.push(handler);
        }
      }),
    } as unknown as Response;
    const next = jest.fn() as NextFunction;

    middleware.use(request, response, next);
    finishHandlers.forEach((handler) => handler());

    expect(next).toHaveBeenCalled();
    expect(logSpy).toHaveBeenCalledWith(
      'GET /api/resource 200 12 - jest 127.0.0.1',
    );
    logSpy.mockRestore();
  });

  it('should log an empty user agent when the header is missing', () => {
    const logSpy = jest.spyOn(Logger.prototype, 'log').mockImplementation();
    const middleware = new LoggerMiddleware();
    const finishHandlers: Array<() => void> = [];
    const request = {
      ip: '127.0.0.1',
      method: 'POST',
      originalUrl: '/api/resource',
      get: jest.fn().mockReturnValue(undefined),
    } as unknown as Request;
    const response = {
      statusCode: 201,
      get: jest.fn().mockReturnValue('0'),
      on: jest.fn((_event: string, handler: () => void) => {
        finishHandlers.push(handler);
      }),
    } as unknown as Response;

    middleware.use(request, response, jest.fn());
    finishHandlers.forEach((handler) => handler());

    expect(logSpy).toHaveBeenCalledWith(
      'POST /api/resource 201 0 -  127.0.0.1',
    );
    logSpy.mockRestore();
  });
});
