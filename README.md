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

The API reads `DATABASE_URL` from `.env`, and every route except `/health` needs the running database.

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

### Errors

Every error under `/api` is JSON in one shape:

```json
{
  "statusCode": 400,
  "errorCode": "VALIDATION_FAILED",
  "message": "Request validation failed",
  "details": [
    { "path": "pageSize", "message": "Too big: expected number to be <=100" }
  ]
}
```

`errorCode` is the name a client tests. `message` is for people and may change. `details` is only there when the request failed validation, with one entry per problem.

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
