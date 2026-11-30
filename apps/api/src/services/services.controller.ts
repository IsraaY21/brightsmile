import { Controller, Get, Query } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiOkResponse,
  ApiOperation,
} from '@nestjs/swagger';
import { errorResponseSchema } from '../common/errors/error-response.js';
import {
  type PaginationQuery,
  paginationQuerySchema,
} from '../common/pagination/pagination.js';
import { type ServicePage, servicePageSchema } from './services.schemas.js';
import { ServicesService } from './services.service.js';

@Controller('services')
export class ServicesController {
  constructor(private readonly servicesService: ServicesService) {}

  @Get()
  @ApiOperation({ summary: 'List the active services, sorted by name' })
  @ApiOkResponse({
    description: 'One page of services',
    standardSchema: servicePageSchema,
  })
  @ApiBadRequestResponse({
    description: 'The query failed validation',
    standardSchema: errorResponseSchema,
  })
  findActive(
    @Query({ schema: paginationQuerySchema }) query: PaginationQuery,
  ): Promise<ServicePage> {
    return this.servicesService.findActive(query);
  }
}
