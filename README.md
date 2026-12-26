# Gateway

API HTTP de la plantilla. Escucha en el puerto `8080`, persiste entidades en MySQL y publica Swagger.

## Requisitos

- Node.js 20
- Yarn 4 (`corepack enable`)
- MySQL local

## Configuración

No pises `.env`. Ese archivo puede tener conexiones reales y no se versiona.

1. Copiá el ejemplo:

```bash
cp .env.example .env.local
```

2. Completá `.env.local` con la base **local**. El proceso carga `.env.local` primero y después `.env`.

Variables:

- `DDBB_HOST`
- `DDBB_USERNAME`
- `DDBB_PASSWORD`
- `DDBB_DATABASE`
- `PORT` (opcional, default `8080`)
- `STORAGE_DRIVER` (default `local`)
- `STORAGE_LOCAL_PATH` (default `uploads`)
- `STORAGE_PUBLIC_BASE_URL` (default `http://127.0.0.1:8080/uploads`)

No versiones `.env`, `.env.local` ni secretos.

## MySQL local

```sql
CREATE DATABASE mysql_microservice;
CREATE USER 'app'@'localhost' IDENTIFIED BY 'app';
GRANT ALL ON mysql_microservice.* TO 'app'@'localhost';
```

En `.env.local`:

```
DDBB_HOST=127.0.0.1
DDBB_USERNAME=app
DDBB_PASSWORD=app
DDBB_DATABASE=mysql_microservice
```

## Arranque

```bash
yarn install
yarn start:dev
```

- API: `http://localhost:8080/api/resource`
- Swagger: `http://localhost:8080/api/swagger`

Prueba:

```bash
curl http://localhost:8080/api/resource
```

El contrato usa `id` numérico. GET, POST y DELETE responden el modelo completo. CORS está habilitado para los clientes locales.

`PUT /api/resource/:id` reemplaza la entidad completa. El body usa el DTO de replace, sin `id`.

`PATCH /api/resource/:id` actualiza solo los campos enviados. Un body vacío responde 400.

La entidad expone `imageUrl`. `POST /api/resource/:id/image` recibe `multipart/form-data` y `DELETE /api/resource/:id/image` borra la imagen. En local los archivos van a disco.

`GET /api/resource` acepta `page`, `limit`, `q`/`search`, `status`, `active`, `sort` y `order`. La respuesta es `{ items, total, page, limit }`.

## Tests

```bash
yarn test
yarn test --coverage
yarn test:e2e
yarn lint
yarn typecheck
```

`yarn test:e2e` levanta Nest en el test y usa SQLite en memoria. La misma suite puede pegarle a una API ya levantada:

```bash
E2E_BASE_URL=http://127.0.0.1:8080 yarn test:e2e:live
E2E_BASE_URL=https://api.tudominio.com yarn test:e2e:live
```

Los e2e siembran y limpian datos por HTTP. El coverage de unit e integration tiene que quedar por encima de 85%. Se miden controller, repository y decorators. No se miden bootstrap, modules, DTOs, entities, config, logger ni los helpers de demo de Nest.

## Qué no versionar

- `.env`
- `.env.local`
- `uploads/`
- logs
- cualquier secreto
