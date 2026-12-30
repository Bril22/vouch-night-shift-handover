import { ValidationPipe } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import {
  contentSecurityPolicy,
  referrerPolicy,
  strictTransportSecurity,
  xContentTypeOptions,
  xFrameOptions,
  xPoweredBy,
} from 'helmet';
import { ErrorFilter } from './common/error.filter.js';
import { limitPerMinute } from './common/rate-limit.js';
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
  app.use(
    contentSecurityPolicy(),
    referrerPolicy(),
    strictTransportSecurity(),
    xContentTypeOptions(),
    xFrameOptions(),
    xPoweredBy(),
  );
  app.enableCors({
    origin: webOrigin.split(',').map((origin) => origin.trim()),
    methods: ['GET', 'POST'],
    exposedHeaders: ['x-request-id'],
  });
  app.useBodyParser('json', { limit: '1mb' });
  app.use('/handover', limitPerMinute(10));
  app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: true }));
  app.useGlobalFilters(new ErrorFilter());
  setupDocs(app);
}
