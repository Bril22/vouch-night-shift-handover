import { ConsoleLogger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module.js';
import { setupApp } from './app.setup.js';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bodyParser: false,
    logger: new ConsoleLogger({ json: true }),
  });
  setupApp(app, { webOrigin: process.env.WEB_ORIGIN, proxies: process.env.VERCEL ? 1 : 0 });
  await app.listen(process.env.PORT ?? 4000);
}
// No await: Vercel serves requests only after this file has finished loading.
void bootstrap();
