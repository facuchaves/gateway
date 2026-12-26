import { Test } from '@nestjs/testing';
import { ValidationPipe } from '@nestjs/common';
import { NestExpressApplication } from '@nestjs/platform-express';
import { join } from 'path';
import { CacheInterceptor } from '@nestjs/cache-manager';
import request from 'supertest';
import { AppModule } from '../../src/app.module';
import { GenericEntity } from '../../src/entity/entities/generic-entity.entity';
import { EntityStatus } from '../../src/entity/entities/entity-status.enum';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { buildCreateEntityDto } from '../helpers/entity.fixture';

const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

describe('AppController (e2e)', () => {
  let app: NestExpressApplication;
  let preloadEntity: GenericEntity;

  beforeAll(async () => {
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideInterceptor(CacheInterceptor)
      .useValue({
        intercept: (_ctx, next) => next.handle(),
      })
      .compile();

    app = moduleFixture.createNestApplication<NestExpressApplication>();
    app.enableCors();
    app.useStaticAssets(join(process.cwd(), 'uploads'), { prefix: '/uploads/' });
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    await app.init();

    const repository = moduleFixture.get<Repository<GenericEntity>>(
      getRepositoryToken(GenericEntity),
    );

    preloadEntity = await repository.save({
      name: 'test entity',
      score: 10,
      active: true,
      status: EntityStatus.ACTIVE,
      contact: { email: 'test@example.com' },
    });
  });

  afterAll(async () => {
    await app.close();
  });

  async function expectError(httpRequest: request.Test, statusCode: number) {
    const response = await httpRequest.expect(statusCode);
    expect(response.body.statusCode).toBe(statusCode);
    expect(response.body.message).toBeDefined();
    return response;
  }

  describe('/api/resource', () => {
    describe('GET', () => {
      it('it should return 200 code', async () => {
        await request(app.getHttpServer()).get('/api/resource').expect(200);
      });

      it('it should allow local React origin', async () => {
        const response = await request(app.getHttpServer())
          .get('/api/resource')
          .set('Origin', 'http://localhost:5173');

        expect(response.headers['access-control-allow-origin']).toBe('*');
      });

      it('it should return the full model', async () => {
        const response = await request(app.getHttpServer()).get(
          '/api/resource',
        );
        expect(response.body).toMatchObject({
          page: 1,
          limit: 10,
        });
        expect(response.body.items[0]).toMatchObject({
          id: 1,
          name: 'test entity',
          score: 10,
          active: true,
          status: 'ACTIVE',
        });
      });

      it('it should filter by search and status', async () => {
        await request(app.getHttpServer())
          .post('/api/resource')
          .send(
            buildCreateEntityDto({
              name: 'Buscable',
              status: EntityStatus.DRAFT,
            }),
          )
          .expect(201);

        const response = await request(app.getHttpServer())
          .get('/api/resource')
          .query({ q: 'Buscable', status: 'DRAFT', sort: 'name', order: 'ASC' })
          .expect(200);

        expect(response.body.items.length).toBeGreaterThanOrEqual(1);
        expect(response.body.items[0].name).toContain('Buscable');
        expect(response.body.items[0].status).toBe('DRAFT');
      });

      it('it should return 400 on invalid list query', async () => {
        await expectError(
          request(app.getHttpServer())
            .get('/api/resource')
            .query({ page: 0, status: 'NOPE', sort: 'unknown' }),
          400,
        );
      });
    });

    describe('GET by id', () => {
      it('it should return the entity', async () => {
        const response = await request(app.getHttpServer())
          .get(`/api/resource/${preloadEntity.id}`)
          .expect(200);

        expect(response.body).toMatchObject({
          id: preloadEntity.id,
          name: 'test entity',
          score: 10,
          active: true,
          status: 'ACTIVE',
        });
      });

      it('it should return 404 when entity doesnt exist', async () => {
        const response = await expectError(
          request(app.getHttpServer()).get('/api/resource/999999'),
          404,
        );

        expect(response.body.message).toContain('999999');
      });

      it('it should return 400 when id is not numeric', async () => {
        await expectError(
          request(app.getHttpServer()).get('/api/resource/abc'),
          400,
        );
      });
    });

    describe('POST', () => {
      it('it should return 201 code', async () => {
        await request(app.getHttpServer())
          .post('/api/resource')
          .send(buildCreateEntityDto({ name: 'Rebeca', score: 67 }))
          .expect(201);
      });

      it('it should return the full model and numeric id', async () => {
        const response = await request(app.getHttpServer())
          .post('/api/resource')
          .send(buildCreateEntityDto({ name: 'Contrato', score: 21 }));

        expect(response.body).toMatchObject({
          name: 'Contrato',
          score: 21,
          active: true,
          status: 'ACTIVE',
        });
        expect(typeof response.body.id).toBe('number');
        expect(response.body.entity_id).toBeUndefined();
      });

      it('it should return 400 on bad params', async () => {
        const response = await expectError(
          request(app.getHttpServer()).post('/api/resource').send({}),
          400,
        );

        expect(Array.isArray(response.body.message)).toBe(true);
      });

      it('it should return 400 on invalid enum', async () => {
        await expectError(
          request(app.getHttpServer())
            .post('/api/resource')
            .send(buildCreateEntityDto({ status: 'NOPE' as any })),
          400,
        );
      });

      it('it should return 400 on invalid score', async () => {
        await expectError(
          request(app.getHttpServer())
            .post('/api/resource')
            .send(buildCreateEntityDto({ score: 101 })),
          400,
        );
      });

      it('it should return 400 on malformed json', async () => {
        await expectError(
          request(app.getHttpServer())
            .post('/api/resource')
            .set('Content-Type', 'application/json')
            .send('{"name":'),
          400,
        );
      });
    });

    describe('PUT', () => {
      it('it should return 200 code', async () => {
        await request(app.getHttpServer())
          .put(`/api/resource/${preloadEntity.id}`)
          .send(buildCreateEntityDto({ name: 'Rebeca', score: 67 }))
          .expect(200);
      });

      it('it should return 404 code when entity doesnt exist', async () => {
        await expectError(
          request(app.getHttpServer())
            .put('/api/resource/-1')
            .send(buildCreateEntityDto({ name: 'Rebeca', score: 67 })),
          404,
        );
      });

      it('it should return 400 when a required field is missing', async () => {
        await expectError(
          request(app.getHttpServer())
            .put(`/api/resource/${preloadEntity.id}`)
            .send({ name: 'Solo nombre' }),
          400,
        );
      });

      it('it should return 400 when id is not numeric', async () => {
        await expectError(
          request(app.getHttpServer())
            .put('/api/resource/abc')
            .send(buildCreateEntityDto({ name: 'Rebeca', score: 67 })),
          400,
        );
      });

      it('it should ignore id in the body and keep the path id', async () => {
        const response = await request(app.getHttpServer())
          .put(`/api/resource/${preloadEntity.id}`)
          .send({
            ...buildCreateEntityDto({ name: 'Reemplazo', score: 33 }),
            id: 999,
          })
          .expect(200);

        expect(response.body.id).toBe(preloadEntity.id);
        expect(response.body.name).toBe('Reemplazo');
      });
    });

    describe('PATCH', () => {
      it('it should update a single field', async () => {
        const response = await request(app.getHttpServer())
          .patch(`/api/resource/${preloadEntity.id}`)
          .send({ active: false })
          .expect(200);

        expect(response.body.active).toBe(false);
        expect(response.body.id).toBe(preloadEntity.id);
      });

      it('it should update only the contact', async () => {
        const response = await request(app.getHttpServer())
          .patch(`/api/resource/${preloadEntity.id}`)
          .send({ contact: { email: 'nuevo@example.com' } })
          .expect(200);

        expect(response.body.contact.email).toBe('nuevo@example.com');
      });

      it('it should return 400 on empty body', async () => {
        const response = await expectError(
          request(app.getHttpServer())
            .patch(`/api/resource/${preloadEntity.id}`)
            .send({}),
          400,
        );

        expect(response.body.message).toBe('Patch body cannot be empty');
      });

      it('it should return 400 on invalid field', async () => {
        await expectError(
          request(app.getHttpServer())
            .patch(`/api/resource/${preloadEntity.id}`)
            .send({ status: 'NOPE' }),
          400,
        );
      });

      it('it should return 404 when entity doesnt exist', async () => {
        await expectError(
          request(app.getHttpServer())
            .patch('/api/resource/-1')
            .send({ active: true }),
          404,
        );
      });

      it('it should return 400 when id is not numeric', async () => {
        await expectError(
          request(app.getHttpServer())
            .patch('/api/resource/abc')
            .send({ active: true }),
          400,
        );
      });
    });

    describe('IMAGE', () => {
      it('it should upload and delete an image', async () => {
        const uploaded = await request(app.getHttpServer())
          .post(`/api/resource/${preloadEntity.id}/image`)
          .attach('file', Buffer.from('fake-image'), {
            filename: 'photo.png',
            contentType: 'image/png',
          })
          .expect(201);

        expect(uploaded.body.imageUrl).toContain(`entities/${preloadEntity.id}/`);

        const deleted = await request(app.getHttpServer())
          .delete(`/api/resource/${preloadEntity.id}/image`)
          .expect(200);

        expect(deleted.body.imageUrl).toBeNull();
      });

      it('it should return 400 on invalid image type', async () => {
        const response = await expectError(
          request(app.getHttpServer())
            .post(`/api/resource/${preloadEntity.id}/image`)
            .attach('file', Buffer.from('nope'), {
              filename: 'notes.txt',
              contentType: 'text/plain',
            }),
          400,
        );

        expect(response.body.message).toBe('Unsupported image type');
      });

      it('it should return 400 when the image file is missing', async () => {
        const response = await expectError(
          request(app.getHttpServer()).post(
            `/api/resource/${preloadEntity.id}/image`,
          ),
          400,
        );

        expect(response.body.message).toBe('Image file is required');
      });

      it('it should return 400 when the image is empty', async () => {
        const response = await expectError(
          request(app.getHttpServer())
            .post(`/api/resource/${preloadEntity.id}/image`)
            .attach('file', Buffer.alloc(0), {
              filename: 'empty.png',
              contentType: 'image/png',
            }),
          400,
        );

        expect(response.body.message).toBe('Invalid image size');
      });

      it('it should return 400 when the image is larger than 2MB', async () => {
        const response = await expectError(
          request(app.getHttpServer())
            .post(`/api/resource/${preloadEntity.id}/image`)
            .attach('file', Buffer.alloc(MAX_IMAGE_BYTES + 1), {
              filename: 'big.png',
              contentType: 'image/png',
            }),
          400,
        );

        expect(response.body.message).toBe('Invalid image size');
      });

      it('it should return 404 when uploading to a missing entity', async () => {
        await expectError(
          request(app.getHttpServer())
            .post('/api/resource/999999/image')
            .attach('file', Buffer.from('fake-image'), {
              filename: 'photo.png',
              contentType: 'image/png',
            }),
          404,
        );
      });

      it('it should return 404 when deleting an image of a missing entity', async () => {
        await expectError(
          request(app.getHttpServer()).delete('/api/resource/999999/image'),
          404,
        );
      });

      it('it should return 400 when image id is not numeric', async () => {
        await expectError(
          request(app.getHttpServer())
            .post('/api/resource/abc/image')
            .attach('file', Buffer.from('fake-image'), {
              filename: 'photo.png',
              contentType: 'image/png',
            }),
          400,
        );
      });
    });

    describe('DELETE', () => {
      it('it should return 204 when entity doesnt exist', async () => {
        await request(app.getHttpServer())
          .delete('/api/resource/999999')
          .expect(204);
      });

      it('it should return 400 when id is not numeric', async () => {
        await expectError(
          request(app.getHttpServer()).delete('/api/resource/abc'),
          400,
        );
      });

      it('it should return 204 code', async () => {
        const created = await request(app.getHttpServer())
          .post('/api/resource')
          .send(buildCreateEntityDto({ name: 'Para borrar' }))
          .expect(201);

        await request(app.getHttpServer())
          .delete(`/api/resource/${created.body.id}`)
          .expect(204);

        await expectError(
          request(app.getHttpServer()).get(`/api/resource/${created.body.id}`),
          404,
        );
      });
    });
  });
});
