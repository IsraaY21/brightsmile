import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { configureApp } from './app.setup.js';
import { buildOpenApiDocument } from './openapi.js';

// The app is created but never listens, so the export opens no port and
// runs no query.
const app = await NestFactory.create(AppModule, { logger: ['error', 'warn'] });
configureApp(app);
const document = buildOpenApiDocument(app);
await app.close();

const file = join(import.meta.dirname, '..', 'openapi.json');
writeFileSync(file, `${JSON.stringify(document, null, 2)}\n`);
console.log('Wrote apps/api/openapi.json');
