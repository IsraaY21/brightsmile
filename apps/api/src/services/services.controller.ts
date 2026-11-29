import { Controller, Get, Query } from '@nestjs/common';
import {
  type Page,
  type PaginationQuery,
  paginationQuerySchema,
} from '../common/pagination/pagination.js';
import { type PublicService, ServicesService } from './services.service.js';

@Controller('services')
export class ServicesController {
  constructor(private readonly servicesService: ServicesService) {}

  @Get()
  findActive(
    @Query({ schema: paginationQuerySchema }) query: PaginationQuery,
  ): Promise<Page<PublicService>> {
    return this.servicesService.findActive(query);
  }
}
