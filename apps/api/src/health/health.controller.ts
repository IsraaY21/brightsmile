import { Controller, Get, VERSION_NEUTRAL } from '@nestjs/common';
import { ApiOkResponse, ApiOperation } from '@nestjs/swagger';
import { healthSchema } from './health.schemas.js';
import { HealthService } from './health.service.js';

// Monitoring tools call /health, so it has no prefix (app.setup.ts) and no
// version.
@Controller({ path: 'health', version: VERSION_NEUTRAL })
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @Get()
  @ApiOperation({ summary: 'Check that the API is running' })
  @ApiOkResponse({
    description: 'The API is running',
    standardSchema: healthSchema,
  })
  check(): { status: string } {
    return this.healthService.check();
  }
}
