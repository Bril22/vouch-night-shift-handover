import { ValidationPipe } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { ErrorFilter } from './common/error.filter.js';
import { requestId } from './common/request-id.middleware.js';

export function setupApp(app: NestExpressApplication, webOrigin = 'http://localhost:3000'): void {
  app.use(requestId);
  app.useBodyParser('json', { limit: '1mb' });
  app.enableCors({ origin: webOrigin.split(','), exposedHeaders: ['x-request-id'] });
  app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: true }));
  app.useGlobalFilters(new ErrorFilter());
}
