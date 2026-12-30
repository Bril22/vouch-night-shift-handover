import { ValidationPipe } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import helmet from 'helmet';
import { ErrorFilter } from './common/error.filter.js';
import { requestId } from './common/request-id.middleware.js';
import { setupDocs } from './docs/docs.setup.js';

export interface AppOptions {
  webOrigin?: string;
  proxies?: number;
}

export function setupApp(
  app: NestExpressApplication,
  { webOrigin = 'http://localhost:3000', proxies = 0 }: AppOptions = {},
): void {
  app.set('trust proxy', proxies);
  app.use(requestId);
  app.use(helmet());
  app.enableCors({
    origin: webOrigin.split(','),
    methods: ['GET', 'POST'],
    exposedHeaders: ['x-request-id'],
  });
  app.useBodyParser('json', { limit: '1mb' });
  app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: true }));
  app.useGlobalFilters(new ErrorFilter());
  setupDocs(app);
}
