import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppLogger } from './common/logging/app-logger.js';
import { envSchema } from './config/env.js';
import { HealthModule } from './health/health.module.js';
import { ServicesModule } from './services/services.module.js';

@Module({
  imports: [
    // The start scripts load .env with Node's --env-file, so the module only
    // checks what is already in the environment.
    ConfigModule.forRoot({
      isGlobal: true,
      ignoreEnvFile: true,
      validationSchema: envSchema,
    }),
    HealthModule,
    ServicesModule,
  ],
  providers: [AppLogger],
})
export class AppModule {}
