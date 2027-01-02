import { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { join } from 'path';
import request from 'supertest';
import { AppModule } from '../../src/app.module';
import { createValidationPipe } from '../../src/validation/create-validation.pipe';
import { HttpExceptionFilter } from '../../src/filters/http-exception.filter';

export type E2eClient = {
  http: () => request.SuperTest<request.Test>;
  close: () => Promise<void>;
};

function normalizeBaseUrl(url: string): string {
  return url.replace(/\/$/, '');
}

async function assertLiveApiIsReachable(baseUrl: string): Promise<void> {
  try {
    await request(baseUrl).get('/api/resource');
  } catch {
    throw new Error(
      `E2E API is not reachable at ${baseUrl}. Start the gateway or check E2E_BASE_URL.`,
    );
  }
}

async function bootLocalApp(): Promise<NestExpressApplication> {
  const moduleFixture = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();

  const app = moduleFixture.createNestApplication<NestExpressApplication>();
  app.enableCors();
  app.useStaticAssets(join(process.cwd(), 'uploads'), { prefix: '/uploads/' });
  app.useGlobalPipes(createValidationPipe());
  app.useGlobalFilters(new HttpExceptionFilter());
  await app.init();

  return app;
}

export async function createE2eClient(): Promise<E2eClient> {
  const liveBaseUrl = process.env.E2E_BASE_URL
    ? normalizeBaseUrl(process.env.E2E_BASE_URL)
    : undefined;

  if (process.env.E2E_REQUIRE_BASE_URL === 'true' && !liveBaseUrl) {
    throw new Error('E2E_BASE_URL is required to run live e2e tests');
  }

  if (liveBaseUrl) {
    await assertLiveApiIsReachable(liveBaseUrl);
    return {
      http: () => request(liveBaseUrl),
      close: async () => undefined,
    };
  }

  const app = await bootLocalApp();
  return {
    http: () => request(app.getHttpServer()),
    close: async () => {
      await app.close();
    },
  };
}
