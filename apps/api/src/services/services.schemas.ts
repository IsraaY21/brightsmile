import { z } from 'zod';
import { paginated } from '../common/pagination/pagination.js';

export const serviceSchema = z
  .object({
    id: z.uuid(),
    name: z.string(),
    description: z.string(),
    durationMinutes: z.int(),
    priceCents: z.int(),
  })
  .meta({ id: 'Service' });

export const servicePageSchema = paginated(serviceSchema).meta({
  id: 'ServicePage',
});

export type ServicePage = z.infer<typeof servicePageSchema>;
