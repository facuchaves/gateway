import request from 'supertest';
import { EntityStatus } from '../../src/entity/entities/entity-status.enum';
import { buildCreateEntityDto } from '../helpers/entity.fixture';
import { PNG_1X1 } from '../helpers/image.fixture';
import { createE2eClient, E2eClient } from './create-e2e-client';

const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

describe('AppController (e2e)', () => {
  let client: E2eClient;
  let preloadEntity: { id: number; name: string };
  const createdIds: number[] = [];
  const runId = `e2e-${Date.now()}`;

  const http = () => client.http();

  async function createEntity(
    overrides: Parameters<typeof buildCreateEntityDto>[0] = {},
  ) {
    const response = await http()
      .post('/api/resource')
      .send(
        buildCreateEntityDto({
          ...overrides,
          name: `${runId}-${overrides.name ?? 'entity'}`,
        }),
      )
      .expect(201);

    createdIds.push(response.body.id);
    return response;
  }

  beforeAll(async () => {
    client = await createE2eClient();
    preloadEntity = (
      await createEntity({
        name: 'seed',
        score: 10,
        status: EntityStatus.ACTIVE,
        contact: { email: 'test@example.com' },
      })
    ).body;
  });

  afterAll(async () => {
    if (!client) {
      return;
    }

    for (const id of createdIds) {
      await http().delete(`/api/resource/${id}`);
    }
    await client.close();
  });

  async function expectError(
    httpRequest: request.Test,
    statusCode: number,
    code?: string,
  ) {
    const response = await httpRequest.expect(statusCode);
    expect(response.body.statusCode).toBe(statusCode);
    expect(response.body.message).toBeDefined();
    expect(response.body.code).toBeDefined();
    if (code) {
      expect(response.body.code).toBe(code);
    }
    return response;
  }

  describe('/api/resource', () => {
    describe('GET', () => {
      it('it should return 200 code', async () => {
        await http().get('/api/resource').expect(200);
      });

      it('it should allow local React origin', async () => {
        const response = await http()
          .get('/api/resource')
          .set('Origin', 'http://localhost:5173');

        expect(response.headers['access-control-allow-origin']).toBe('*');
      });

      it('it should return the full model', async () => {
        const response = await http()
          .get('/api/resource')
          .query({ q: preloadEntity.name, limit: 10 })
          .expect(200);

        expect(response.body).toMatchObject({
          page: 1,
          limit: 10,
        });
        expect(response.body.items[0]).toMatchObject({
          id: preloadEntity.id,
          name: preloadEntity.name,
          score: 10,
          active: true,
          status: 'ACTIVE',
        });
      });

      it('it should filter by search and status', async () => {
        const searchable = (
          await createEntity({
            name: 'searchable',
            status: EntityStatus.DRAFT,
          })
        ).body;

        const response = await http()
          .get('/api/resource')
          .query({
            q: searchable.name,
            status: 'DRAFT',
            sort: 'name',
            order: 'ASC',
          })
          .expect(200);

        expect(response.body.items.length).toBeGreaterThanOrEqual(1);
        expect(response.body.items[0].name).toContain(searchable.name);
        expect(response.body.items[0].status).toBe('DRAFT');
      });

      it('it should return 422 on invalid list query', async () => {
        await expectError(
          http()
            .get('/api/resource')
            .query({ page: 0, status: 'NOPE', sort: 'unknown' }),
          422,
          'VALIDATION_FAILED',
        );
      });
    });

    describe('GET by id', () => {
      it('it should return the entity', async () => {
        const response = await http()
          .get(`/api/resource/${preloadEntity.id}`)
          .expect(200);

        expect(response.body).toMatchObject({
          id: preloadEntity.id,
          name: preloadEntity.name,
          score: 10,
          active: true,
          status: 'ACTIVE',
        });
      });

      it('it should return 404 when entity doesnt exist', async () => {
        const response = await expectError(
          http().get('/api/resource/999999'),
          404,
          'ENTITY_NOT_FOUND',
        );

        expect(response.body.message).toContain('999999');
      });

      it('it should return 400 when id is not numeric', async () => {
        await expectError(
          http().get('/api/resource/abc'),
          400,
          'MALFORMED_REQUEST',
        );
      });
    });

    describe('POST', () => {
      it('it should return 201 code and Location', async () => {
        const response = await createEntity({ name: 'created', score: 67 });

        expect(response.headers.location).toBe(
          `/api/resource/${response.body.id}`,
        );
      });

      it('it should return the full model and numeric id', async () => {
        const response = (await createEntity({ name: 'contract', score: 21 }))
          .body;

        expect(response).toMatchObject({
          name: `${runId}-contract`,
          score: 21,
          active: true,
          status: 'ACTIVE',
        });
        expect(typeof response.id).toBe('number');
        expect(response.entity_id).toBeUndefined();
      });

      it('it should return 422 on bad params', async () => {
        const response = await expectError(
          http().post('/api/resource').send({}),
          422,
          'VALIDATION_FAILED',
        );

        expect(Array.isArray(response.body.message)).toBe(true);
      });

      it('it should return 422 on invalid enum', async () => {
        await expectError(
          http()
            .post('/api/resource')
            .send(buildCreateEntityDto({ status: 'NOPE' as any })),
          422,
          'VALIDATION_FAILED',
        );
      });

      it('it should return 422 on invalid score', async () => {
        await expectError(
          http()
            .post('/api/resource')
            .send(buildCreateEntityDto({ score: 101 })),
          422,
          'VALIDATION_FAILED',
        );
      });

      it('it should return 422 on unknown field', async () => {
        await expectError(
          http()
            .post('/api/resource')
            .send({ ...buildCreateEntityDto(), extra: true }),
          422,
          'VALIDATION_FAILED',
        );
      });

      it('it should return 400 on malformed json', async () => {
        await expectError(
          http()
            .post('/api/resource')
            .set('Content-Type', 'application/json')
            .send('{"name":'),
          400,
          'MALFORMED_REQUEST',
        );
      });
    });

    describe('PUT', () => {
      it('it should return 200 code', async () => {
        await http()
          .put(`/api/resource/${preloadEntity.id}`)
          .send(buildCreateEntityDto({ name: `${runId}-replaced`, score: 67 }))
          .expect(200);
      });

      it('it should return 404 code when entity doesnt exist', async () => {
        await expectError(
          http()
            .put('/api/resource/-1')
            .send(buildCreateEntityDto({ name: 'Rebeca', score: 67 })),
          404,
          'ENTITY_NOT_FOUND',
        );
      });

      it('it should return 422 when a required field is missing', async () => {
        await expectError(
          http()
            .put(`/api/resource/${preloadEntity.id}`)
            .send({ name: 'Solo nombre' }),
          422,
          'VALIDATION_FAILED',
        );
      });

      it('it should return 400 when id is not numeric', async () => {
        await expectError(
          http()
            .put('/api/resource/abc')
            .send(buildCreateEntityDto({ name: 'Rebeca', score: 67 })),
          400,
          'MALFORMED_REQUEST',
        );
      });

      it('it should reject id in the body', async () => {
        await expectError(
          http()
            .put(`/api/resource/${preloadEntity.id}`)
            .send({
              ...buildCreateEntityDto({ name: `${runId}-put-id`, score: 33 }),
              id: 999,
            }),
          422,
          'VALIDATION_FAILED',
        );
      });
    });

    describe('PATCH', () => {
      it('it should update a single field', async () => {
        const response = await http()
          .patch(`/api/resource/${preloadEntity.id}`)
          .send({ active: false })
          .expect(200);

        expect(response.body.active).toBe(false);
        expect(response.body.id).toBe(preloadEntity.id);

        const fresh = await http()
          .get(`/api/resource/${preloadEntity.id}`)
          .expect(200);
        expect(fresh.body.active).toBe(false);
      });

      it('it should update only the contact email', async () => {
        const response = await http()
          .patch(`/api/resource/${preloadEntity.id}`)
          .send({ contact: { email: 'nuevo@example.com' } })
          .expect(200);

        expect(response.body.contact.email).toBe('nuevo@example.com');
      });

      it('it should update only the contact phone', async () => {
        const response = await http()
          .patch(`/api/resource/${preloadEntity.id}`)
          .send({ contact: { phone: '222' } })
          .expect(200);

        expect(response.body.contact.phone).toBe('222');
        expect(response.body.contact.email).toBe('nuevo@example.com');
      });

      it('it should clear optional fields with null', async () => {
        const response = await http()
          .patch(`/api/resource/${preloadEntity.id}`)
          .send({ description: null, dueDate: null, contact: { phone: null } })
          .expect(200);

        expect(response.body.description).toBeNull();
        expect(response.body.dueDate).toBeNull();
        expect(response.body.contact.phone).toBeNull();
      });

      it('it should return 422 on empty body', async () => {
        const response = await expectError(
          http().patch(`/api/resource/${preloadEntity.id}`).send({}),
          422,
          'PATCH_BODY_EMPTY',
        );

        expect(response.body.message).toBe('Patch body cannot be empty');
      });

      it('it should return 422 on invalid field', async () => {
        await expectError(
          http()
            .patch(`/api/resource/${preloadEntity.id}`)
            .send({ status: 'NOPE' }),
          422,
          'VALIDATION_FAILED',
        );
      });

      it('it should return 404 when entity doesnt exist', async () => {
        await expectError(
          http().patch('/api/resource/-1').send({ active: true }),
          404,
          'ENTITY_NOT_FOUND',
        );
      });

      it('it should return 400 when id is not numeric', async () => {
        await expectError(
          http().patch('/api/resource/abc').send({ active: true }),
          400,
          'MALFORMED_REQUEST',
        );
      });
    });

    describe('IMAGE', () => {
      it('it should upload and delete an image', async () => {
        const uploaded = await http()
          .post(`/api/resource/${preloadEntity.id}/image`)
          .attach('file', PNG_1X1, {
            filename: 'photo.png',
            contentType: 'image/png',
          })
          .expect(201);

        expect(uploaded.body.imageUrl).toContain(
          `entities/${preloadEntity.id}/`,
        );

        const deleted = await http()
          .delete(`/api/resource/${preloadEntity.id}/image`)
          .expect(200);

        expect(deleted.body.imageUrl).toBeNull();
      });

      it('it should return 422 when the content is not an image', async () => {
        const response = await expectError(
          http()
            .post(`/api/resource/${preloadEntity.id}/image`)
            .attach('file', Buffer.from('fake-image'), {
              filename: 'photo.png',
              contentType: 'image/png',
            }),
          422,
          'IMAGE_TYPE_UNSUPPORTED',
        );

        expect(response.body.message).toBe('Unsupported image type');
      });

      it('it should return 422 on invalid image type', async () => {
        const response = await expectError(
          http()
            .post(`/api/resource/${preloadEntity.id}/image`)
            .attach('file', Buffer.from('nope'), {
              filename: 'notes.txt',
              contentType: 'text/plain',
            }),
          422,
          'IMAGE_TYPE_UNSUPPORTED',
        );

        expect(response.body.message).toBe('Unsupported image type');
      });

      it('it should return 422 when the image file is missing', async () => {
        const response = await expectError(
          http().post(`/api/resource/${preloadEntity.id}/image`),
          422,
          'IMAGE_REQUIRED',
        );

        expect(response.body.message).toBe('Image file is required');
      });

      it('it should return 422 when the image is empty', async () => {
        const response = await expectError(
          http()
            .post(`/api/resource/${preloadEntity.id}/image`)
            .attach('file', Buffer.alloc(0), {
              filename: 'empty.png',
              contentType: 'image/png',
            }),
          422,
          'IMAGE_SIZE_INVALID',
        );

        expect(response.body.message).toBe('Invalid image size');
      });

      it('it should return 422 when the image is larger than 2MB', async () => {
        const response = await expectError(
          http()
            .post(`/api/resource/${preloadEntity.id}/image`)
            .attach('file', Buffer.alloc(MAX_IMAGE_BYTES + 1), {
              filename: 'big.png',
              contentType: 'image/png',
            }),
          422,
          'IMAGE_SIZE_INVALID',
        );

        expect(response.body.message).toBe('Invalid image size');
      });

      it('it should return 404 when uploading to a missing entity', async () => {
        await expectError(
          http()
            .post('/api/resource/999999/image')
            .attach('file', PNG_1X1, {
              filename: 'photo.png',
              contentType: 'image/png',
            }),
          404,
          'ENTITY_NOT_FOUND',
        );
      });

      it('it should return 404 when deleting an image of a missing entity', async () => {
        await expectError(
          http().delete('/api/resource/999999/image'),
          404,
          'ENTITY_NOT_FOUND',
        );
      });

      it('it should return 400 when image id is not numeric', async () => {
        await expectError(
          http()
            .post('/api/resource/abc/image')
            .attach('file', PNG_1X1, {
              filename: 'photo.png',
              contentType: 'image/png',
            }),
          400,
          'MALFORMED_REQUEST',
        );
      });
    });

    describe('DELETE', () => {
      it('it should return 404 when entity doesnt exist', async () => {
        await expectError(
          http().delete('/api/resource/999999'),
          404,
          'ENTITY_NOT_FOUND',
        );
      });

      it('it should return 400 when id is not numeric', async () => {
        await expectError(
          http().delete('/api/resource/abc'),
          400,
          'MALFORMED_REQUEST',
        );
      });

      it('it should return 204 code', async () => {
        const created = (await createEntity({ name: 'to-delete' })).body;

        await http().delete(`/api/resource/${created.id}`).expect(204);

        await expectError(
          http().get(`/api/resource/${created.id}`),
          404,
          'ENTITY_NOT_FOUND',
        );
      });
    });
  });
});
