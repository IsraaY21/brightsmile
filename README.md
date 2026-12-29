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

Set `BETTER_AUTH_SECRET` in `.env` to a random value of your own. This prints one:

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"
```

## Run the database and the mail server

Docker Desktop must be running.

```bash
docker compose up -d --wait
pnpm --filter api db:migrate
pnpm --filter api db:seed
```

This starts PostgreSQL and [Mailpit](https://mailpit.axllent.org), applies the migrations and seeds five services. Mailpit is the SMTP server for development: it keeps every email that the API sends, delivers none, and shows them at `http://localhost:8025`.

To check the seed:

```bash
docker compose exec -T postgres psql -U brightsmile -d brightsmile -c "SELECT name, price_cents FROM services ORDER BY name;"
```

Stop both with `docker compose stop`. The data and the emails stay. `docker compose down` removes the emails, and with `-v` also the database.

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

A list takes `page` (1 to 10 000, default 1) and `pageSize` (1 to 100, default 20) in the query, and answers 400 for any other key:

```bash
curl "http://localhost:3000/api/v1/services?page=2&pageSize=2"
```

### Settings

The settings are environment variables. The start scripts load them from `.env`.

- `DATABASE_URL`, required: the address of the PostgreSQL database, starting with `postgresql://`.
- `BETTER_AUTH_SECRET`, required: at least 32 characters. It signs the session cookies, so a new value signs every user out.
- `BETTER_AUTH_URL`, default `http://localhost:3000`: the address under which clients reach the API. See [Sign-up and sign-in](#sign-up-and-sign-in).
- `SMTP_URL`, required: the SMTP server that sends the emails, starting with `smtp://` or `smtps://`. For Mailpit it is `smtp://localhost:1025`.
- `MAIL_FROM`, default `BrightSmile <no-reply@brightsmile.example>`: the sender of every email.
- `PORT`, default `3000`: the port the API listens on.
- `LOG_LEVEL`, default `log`: `fatal`, `error`, `warn`, `log`, `debug` or `verbose`. The API writes this level and every more serious one.
- `NODE_ENV`, default `development`: `development`, `test` or `production`. In production every log line is one JSON object, and the API docs are not served.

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

### Sign-up and sign-in

[Better Auth](https://better-auth.com) handles accounts and sessions. Its routes are under `/api/auth`, next to the versioned API:

- `POST /api/auth/sign-up/email` takes `name`, `email` and `password` (8 to 128 characters), creates the user and sends an email with a verification link. It opens no session.
- `GET /api/auth/verify-email?token=...` is that link. It marks the address as verified. The token is signed and works for 60 minutes.
- `POST /api/auth/send-verification-email` takes `email` and sends a new link.
- `POST /api/auth/sign-in/email` takes `email` and `password`. Until the address is verified it answers 403 with `EMAIL_NOT_VERIFIED` and sends a new link.
- `GET /api/auth/get-session` answers the session and the user that belong to the cookie, or `null`.
- `POST /api/auth/sign-out` deletes the session.

```bash
curl -i -H "Content-Type: application/json" -d '{"name":"Mona Test","email":"mona@example.com","password":"tooth-fairy-42"}' http://localhost:3000/api/auth/sign-up/email
```

The email is in Mailpit at `http://localhost:8025`. Open its link, then sign in.

Sign-up answers an address that has an account like a new one, and `send-verification-email` answers every address the same way, so neither tells who has an account. The owner of a known address gets an email that says so. An email is sent after the answer. When that fails, the log has `Could not send an email` with the code of the error, and the next sign-in sends a new link.

A session is a row in the `sessions` table and lasts seven days. The client holds its token in the `better-auth.session_token` cookie, which is `HttpOnly` and signed with `BETTER_AUTH_SECRET`. A password is stored as a scrypt hash in `accounts.password`.

These routes differ from the rest of the API in three points:

- An error has the form of Better Auth, `{ "message": "Invalid email or password", "code": "INVALID_EMAIL_OR_PASSWORD" }`, and a client tests `code`. Only an unexpected failure answers the 500 described in [Errors](#errors).
- A `POST` that carries a cookie needs an `Origin` header with the origin of `BETTER_AUTH_URL`. Any other origin, or none, answers 403. A browser sends the header by itself. With curl, add `-H "Origin: http://localhost:3000"`.
- They are not listed in the [API docs](#api-docs).

### API docs

Outside production the API serves its own documentation:

- `http://localhost:3000/docs` is a Swagger UI page that lists every endpoint and can call it.
- `http://localhost:3000/docs-json` is the same description as an OpenAPI document.

The description is built from the zod schemas and the decorators on the controllers. A copy is committed as `apps/api/openapi.json`, and an e2e test fails while that file does not match the code. After a change to an endpoint, write both generated files again:

```bash
pnpm --filter api openapi:export
pnpm --filter @brightsmile/api-client generate
```

The first command writes `apps/api/openapi.json`. The second turns it into the types of [the API client](#the-api-client).

## Run the web app

The web app is a Next.js app in `apps/web`. Start it in a second terminal, next to the running API:

```bash
pnpm --filter web dev
```

Open `http://localhost:3001`. The landing page shows the first three services, and `http://localhost:3001/services` lists them all. While the list loads, the page shows placeholder cards. With no services it says so, and when the API does not answer it shows a message with a "Try again" button.

The browser never calls the API on port 3000 itself. It asks the web app for `/api/...`, and Next.js forwards the request to the API, so the page and the API share one origin. The address of the API comes from the `API_URL` environment variable and defaults to `http://localhost:3000`.

### Styles and components

The web app is styled with Tailwind CSS 4, which needs no config file. The design tokens (colours, fonts, corner radii and one shadow) are in `apps/web/src/app/globals.css`: `:root` holds the values, and `@theme inline` turns each one into Tailwind classes such as `bg-primary` or `text-muted-foreground`. A component uses these classes and never a colour value of its own. The site has a light theme only.

The fonts are Plus Jakarta Sans and Instrument Serif. `next/font` downloads them when the app is built and serves them from the app itself, so the browser asks no other server for them.

`apps/web/src/components/ui` holds components from [shadcn/ui](https://ui.shadcn.com). They are source files of this project: restyled for the tokens and formatted with Prettier. To add one:

```bash
pnpm --filter web exec shadcn add dialog
pnpm --filter web exec prettier --write src/components/ui
```

The first command reads `apps/web/components.json` and writes `src/components/ui/dialog.tsx`. It asks before it replaces a file that is already there, because that would undo the restyling.

## The API client

`packages/api-client` is the workspace package `@brightsmile/api-client`. It holds the types generated from `apps/api/openapi.json` (`src/schema.d.ts`, never edited by hand) and a small client built on `openapi-fetch`:

```ts
import { createApiClient } from '@brightsmile/api-client';

const api = createApiClient();
const { data, error } = await api.GET('/api/v1/services', {
  params: { query: { page: 2 } },
});
```

TypeScript checks the path, the query and the answer against the description of the API, so a call to an endpoint that does not exist does not compile. The web app creates its client in `apps/web/src/lib/api.ts`.

## Run the tests

```bash
pnpm --filter api test
pnpm --filter api test:e2e
pnpm --filter web test
```

The e2e tests need the running database and Mailpit. They use a database of their own, `brightsmile_test`, on the same server. The first run creates it, and every run applies the migrations to it. The development data is not touched. They send to Mailpit at `smtp://localhost:1025`, whatever `SMTP_URL` is, and each run leaves one test email there.

## Run all checks

```bash
pnpm check
```

This runs the `check` script of every project side by side. For the API it runs the linter, the type check, the unit tests and the e2e tests. For the web app it runs the linter, the type check, the unit tests and a production build. For the API client it checks that the generated types match `apps/api/openapi.json`, and runs the type check. Each project stops at its first failure. The API part needs the running database and Mailpit.

To check one project:

```bash
pnpm --filter api check
pnpm --filter web check
pnpm --filter @brightsmile/api-client check
```

GitHub Actions runs all three on every pull request and on every push to `main`, as the jobs `api`, `web` and `api-client`. The `api` job starts PostgreSQL and Mailpit from `compose.yaml`, and the other two need neither. The workflow is `.github/workflows/ci.yml`.
