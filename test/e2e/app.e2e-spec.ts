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
        await request(app.getHttpServer())
          .post('/api/resource')
          .send({})
          .expect(400);
      });

      it('it should return 400 on invalid enum', async () => {
        await request(app.getHttpServer())
          .post('/api/resource')
          .send(buildCreateEntityDto({ status: 'NOPE' as any }))
          .expect(400);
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
        await request(app.getHttpServer())
          .put(`/api/resource/-1`)
          .send(buildCreateEntityDto({ name: 'Rebeca', score: 67 }))
          .expect(404);
      });

      it('it should return 400 when a required field is missing', async () => {
        await request(app.getHttpServer())
          .put(`/api/resource/${preloadEntity.id}`)
          .send({ name: 'Solo nombre' })
          .expect(400);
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
        await request(app.getHttpServer())
          .patch(`/api/resource/${preloadEntity.id}`)
          .send({})
          .expect(400);
      });

      it('it should return 400 on invalid field', async () => {
        await request(app.getHttpServer())
          .patch(`/api/resource/${preloadEntity.id}`)
          .send({ status: 'NOPE' })
          .expect(400);
      });

      it('it should return 404 when entity doesnt exist', async () => {
        await request(app.getHttpServer())
          .patch('/api/resource/-1')
          .send({ active: true })
          .expect(404);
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
        await request(app.getHttpServer())
          .post(`/api/resource/${preloadEntity.id}/image`)
          .attach('file', Buffer.from('nope'), {
            filename: 'notes.txt',
            contentType: 'text/plain',
          })
          .expect(400);
      });
    });

    describe('DELETE', () => {
      it('it should return 204 code', async () => {
        await request(app.getHttpServer())
          .delete('/api/resource/1')
          .expect(204);
      });
    });
  });
});
