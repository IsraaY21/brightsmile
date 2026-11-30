import { Logger } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';

const logger = new Logger('HTTP');

export function accessLogMiddleware(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const startedAt = performance.now();
  res.once('finish', () => {
    // Not req.path: inside a router Express cuts the matched prefix off it.
    const path = req.originalUrl.split('?')[0];
    const ms = Math.round(performance.now() - startedAt);
    logger.log(`${req.method} ${path} ${res.statusCode} ${ms}ms`);
  });
  next();
}
