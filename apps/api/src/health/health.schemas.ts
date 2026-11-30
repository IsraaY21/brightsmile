import { z } from 'zod';

export const healthSchema = z
  .object({
    status: z.string(),
  })
  .meta({ id: 'Health' });
