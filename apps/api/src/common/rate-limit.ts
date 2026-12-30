import { HttpException, HttpStatus } from '@nestjs/common';
import { type RateLimitRequestHandler, rateLimit } from 'express-rate-limit';

export function limitPerMinute(limit: number): RateLimitRequestHandler {
  return rateLimit({
    windowMs: 60_000,
    limit,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (_request, _response, next) =>
      next(
        new HttpException(
          'Too many requests. Try again in a minute.',
          HttpStatus.TOO_MANY_REQUESTS,
        ),
      ),
  });
}
