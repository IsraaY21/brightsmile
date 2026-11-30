# BrightSmile

[![CI](https://github.com/IsraaY21/brightsmile/actions/workflows/ci.yml/badge.svg)](https://github.com/IsraaY21/brightsmile/actions/workflows/ci.yml)

BrightSmile is an appointment booking system for a dental clinic. A patient picks a service, a doctor and a free time, and books it. The clinic's staff see the day's appointments, and the same time can never be booked twice.

Stack: NestJS, Next.js, React Native, PostgreSQL, Redis and Docker.

## Status

Work in progress.

## Requirements

- Node.js 24 or newer
- pnpm 12
- Docker Desktop

## Getting started

```bash
git clone https://github.com/IsraaY21/brightsmile.git
cd brightsmile
pnpm install
cp .env.example .env
```

Set a password in `.env`, in both `POSTGRES_PASSWORD` and `DATABASE_URL`. Use letters, digits and `-` only: `@`, `:` and `/` break the URL.

## Run the database

Docker Desktop must be running.

```bash
docker compose up -d --wait
pnpm --filter api db:migrate
pnpm --filter api db:seed
```

This starts PostgreSQL, applies the migrations and seeds five services. To check the seed:

```bash
docker compose exec -T postgres psql -U brightsmile -d brightsmile -c "SELECT name, price_cents FROM services ORDER BY name;"
```

Stop the database with `docker compose stop`. The data stays.

## Run the API

The API reads its settings from `.env` (see [Settings](#settings)), and every route except `/health` needs the running database.

```bash
pnpm --filter api start:dev
```

The API listens on `http://localhost:3000`. Check it from a second terminal:

```bash
curl http://localhost:3000/health
curl http://localhost:3000/api/v1/services
```

The first answer is `{"status":"ok"}`. The second is the first page of the active services, sorted by name. The rows are in `data`, and `meta` holds `page`, `pageSize` and `total`, the number of rows on all pages.

A list takes `page` (from 1) and `pageSize` (1 to 100, default 20) in the query:

```bash
curl "http://localhost:3000/api/v1/services?page=2&pageSize=2"
```

### Settings

The settings are environment variables. The start scripts load them from `.env`.

- `DATABASE_URL`, required: the address of the PostgreSQL database, starting with `postgresql://`.
- `PORT`, default `3000`: the port the API listens on.
- `LOG_LEVEL`, default `log`: `fatal`, `error`, `warn`, `log`, `debug` or `verbose`. The API writes this level and every more serious one.
- `NODE_ENV`, default `development`: `development`, `test` or `production`. In production every log line is one JSON object.

The API checks them before it starts, against the schema in `apps/api/src/config/env.ts`. With a missing or wrong value it does not start, and the message names every variable that failed.

### Request ids and logs

Every answer has an `X-Request-Id` header. A client can send its own id in the same header of the request: 1 to 64 letters, digits, `-` or `_`. Without one, or with one that does not fit, the API makes a new id.

The id is in every log line written while the request is handled, and in the body of an error. To follow one request, search the log for its id:

```text
LOG [HTTP] GET /api/v1/services 200 28ms { requestId: 'fc191f6a-cba2-40f5-b4b8-5ddcc6c7c2a8' }
```

Every answer also carries the security headers of NestJS (`app.useSecurityHeaders()`), such as `Content-Security-Policy` and `X-Content-Type-Options`.

### Errors

Every error under `/api` is JSON in one shape:

```json
{
  "statusCode": 400,
  "errorCode": "VALIDATION_FAILED",
  "message": "Request validation failed",
  "details": [
    { "path": "pageSize", "message": "Too big: expected number to be <=100" }
  ],
  "requestId": "fc191f6a-cba2-40f5-b4b8-5ddcc6c7c2a8"
}
```

`errorCode` is the name a client tests. `message` is for people and may change. `details` is only there when the request failed validation, with one entry per problem. `requestId` is the id from the `X-Request-Id` header of the answer.

An error without a code of its own takes the name of its status, such as `NOT_FOUND`. An unexpected failure answers 500 with `INTERNAL_SERVER_ERROR`, and the reason is only in the log of the API.

## Run the web app

The web app is a Next.js app in `apps/web`. Start it in a second terminal, next to the running API:

```bash
pnpm --filter web dev
```

Open `http://localhost:3001`. The page lists the services.

The browser never calls the API on port 3000 itself. It asks the web app for `/api/...`, and Next.js forwards the request to the API, so the page and the API share one origin. The address of the API comes from the `API_URL` environment variable and defaults to `http://localhost:3000`.

## Run the tests

```bash
pnpm --filter api test
pnpm --filter api test:e2e
pnpm --filter web test
```

The e2e tests need the running database. They use a database of their own, `brightsmile_test`, on the same server. The first run creates it, and every run applies the migrations to it. The development data is not touched.

## Run all checks

```bash
pnpm check
```

This runs the `check` script of both apps side by side. For the API it runs the linter, the type check, the unit tests and the e2e tests. For the web app it runs the linter, the type check, the unit tests and a production build. Each app stops at its first failure. The API part needs the running database.

To check one app:

```bash
pnpm --filter api check
pnpm --filter web check
```

GitHub Actions runs both on every pull request and on every push to `main`, as the jobs `api` and `web`. The `api` job starts PostgreSQL from `compose.yaml`, and the `web` job needs no database. The workflow is `.github/workflows/ci.yml`.
