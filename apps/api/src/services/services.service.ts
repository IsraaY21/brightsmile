import { Inject, Injectable } from '@nestjs/common';
import { asc, eq } from 'drizzle-orm';
import {
  type Page,
  type PaginationQuery,
  toOffset,
  toPage,
} from '../common/pagination/pagination.js';
import { DATABASE, type Database } from '../db/database.module.js';
import { type Service, services } from '../db/schema/index.js';

// Named columns: is_active and created_at stay inside the API, and a column
// added later is not sent until it is listed here.
const publicColumns = {
  id: services.id,
  name: services.name,
  description: services.description,
  durationMinutes: services.durationMinutes,
  priceCents: services.priceCents,
};

export type PublicService = Pick<Service, keyof typeof publicColumns>;

@Injectable()
export class ServicesService {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  async findActive(query: PaginationQuery): Promise<Page<PublicService>> {
    const isActive = eq(services.isActive, true);
    const [rows, total] = await Promise.all([
      this.db
        .select(publicColumns)
        .from(services)
        .where(isActive)
        .orderBy(asc(services.name))
        .limit(query.pageSize)
        .offset(toOffset(query)),
      this.db.$count(services, isActive),
    ]);
    return toPage(rows, total, query);
  }
}
