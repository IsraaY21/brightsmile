import {
  INestApplication,
  StandardSchemaValidationPipe,
  VersioningType,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AllExceptionsFilter } from './common/errors/all-exceptions.filter.js';
import { validationFailed } from './common/errors/validation-failed.exception.js';
import { accessLogMiddleware } from './common/logging/access-log.middleware.js';
import { requestIdMiddleware } from './common/request-context/request-id.middleware.js';
import type { Env } from './config/env.js';
import { setupDocs } from './openapi.js';

// Used by main.ts and by the e2e tests, so the tests call the same URLs as
// a real client.
export function configureApp(app: INestApplication): void {
  app.useSecurityHeaders();
  // Registered before the body parser and the routes, so that everything
  // that can fail runs inside the context of the request.
  app.use(requestIdMiddleware);
  app.use(accessLogMiddleware);
  app.setGlobalPrefix('api', { exclude: ['health'] });
  app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' });
  app.useGlobalPipes(
    new StandardSchemaValidationPipe({ exceptionFactory: validationFailed }),
  );
  app.useGlobalFilters(new AllExceptionsFilter());

  // The docs page has no sign-in, so production does not serve it.
  const config = app.get<ConfigService<Env, true>>(ConfigService);
  if (config.get('NODE_ENV', { infer: true }) !== 'production') {
    setupDocs(app);
  }
}
