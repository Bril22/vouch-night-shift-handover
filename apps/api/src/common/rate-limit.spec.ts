import { Module } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import type { Request, Response } from 'express';
import request from 'supertest';
import { limitPerMinute } from './rate-limit.js';

@Module({})
class EmptyModule {}

describe('limitPerMinute', () => {
  let app: NestExpressApplication;

  beforeEach(async () => {
    app = await NestFactory.create<NestExpressApplication>(EmptyModule, { logger: false });
    app.set('trust proxy', 1);
    app.use(limitPerMinute(1));
    app.use((_request: Request, response: Response) => void response.send('ok'));
    await app.init();
  });
  afterEach(() => app.close());

  const from = (address: string) =>
    request(app.getHttpServer()).get('/').set('x-forwarded-for', address);

  it('rejects a client over the limit and says when to try again', async () => {
    await from('203.0.113.1').expect(200);
    const rejected = await from('203.0.113.1').expect(429);
    expect(rejected.body.message).toBe('Too many requests. Try again in a minute.');
    expect(Number(rejected.headers['retry-after'])).toBeGreaterThan(0);
  });

  it('counts every client separately', async () => {
    await from('203.0.113.1').expect(200);
    await from('203.0.113.2').expect(200);
    await from('203.0.113.1').expect(429);
  });
});
