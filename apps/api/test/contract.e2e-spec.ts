import type { NestExpressApplication } from '@nestjs/platform-express';
import type { OpenAPIObject } from '@nestjs/swagger';
import request from 'supertest';
import { startApp } from './app.js';
import { SampleReader } from './sample-reader.js';
import { sampleRequest } from './sample.js';

const ORIGIN = 'http://localhost:3000';

describe('API contract', () => {
  let app: NestExpressApplication;
  let contract: OpenAPIObject;

  beforeAll(async () => {
    app = await startApp(new SampleReader());
    contract = (await request(app.getHttpServer()).get('/doc/openapi.json').expect(200)).body;
  });
  afterAll(() => app.close());

  const fieldsOf = (schema: string) => {
    const found = contract.components?.schemas?.[schema];
    return found && 'properties' in found ? Object.keys(found.properties ?? {}).sort() : [];
  };

  it('describes every route and failure', () => {
    expect(Object.keys(contract.paths).sort()).toEqual(['/handover', '/health']);
    expect(Object.keys(contract.paths['/handover'].post?.responses ?? {})).toEqual([
      '200',
      '400',
      '413',
      '429',
      '502',
    ]);
  });

  it('shows the contract as a page', async () => {
    const page = await request(app.getHttpServer()).get('/doc').expect(200);
    expect(page.text).toContain('Night-shift handover API');
    for (const file of ['swagger-ui.css', 'swagger-ui-bundle.js']) {
      await request(app.getHttpServer()).get(`/doc/${file}`).expect(200);
    }
  });

  it('matches what the handover really returns', async () => {
    const { body } = await request(app.getHttpServer())
      .post('/handover')
      .send(sampleRequest('2026-05-30'))
      .expect(200);
    const parts: [string, object[]][] = [
      ['HandoverDto', [body]],
      ['HandoverItemDto', body.items],
      ['FlagDto', body.items.flatMap(({ flags }: { flags: object[] }) => flags)],
      ['HistoryLineDto', body.items.flatMap(({ history }: { history: object[] }) => history)],
      ['SourceDto', Object.values(body.sources)],
      ['OmittedEntryDto', body.omitted],
    ];
    for (const [schema, objects] of parts) {
      expect(objects.length).toBeGreaterThan(0);
      for (const value of objects) expect(Object.keys(value).sort()).toEqual(fieldsOf(schema));
    }
  });

  it('sends security headers and allows only the page to read answers', async () => {
    const server = app.getHttpServer();
    const allowed = await request(server).get('/doc/openapi.json').set('origin', ORIGIN);
    expect(allowed.headers).toMatchObject({
      'x-content-type-options': 'nosniff',
      'access-control-allow-origin': ORIGIN,
    });
    expect(allowed.headers['x-powered-by']).toBeUndefined();

    const other = await request(server).get('/doc/openapi.json').set('origin', 'https://evil.test');
    expect(other.headers['access-control-allow-origin']).not.toBe('https://evil.test');
  });

  it('lets the page read the reason for a rejected body', async () => {
    const response = await request(app.getHttpServer())
      .post('/handover')
      .set('origin', ORIGIN)
      .type('json')
      .send('{"hotel":')
      .expect(400);
    expect(response.headers['access-control-allow-origin']).toBe(ORIGIN);
  });
});

describe('Rate limit', () => {
  it('stops the eleventh handover in a minute, but never the health check', async () => {
    const app = await startApp(new SampleReader());
    const server = app.getHttpServer();
    const statuses: number[] = [];
    for (let i = 0; i < 11; i += 1) {
      statuses.push((await request(server).post('/handover').send({})).status);
    }
    expect(statuses).toEqual([...Array<number>(10).fill(400), 429]);
    const stopped = await request(server).post('/handover').set('origin', ORIGIN).send({});
    expect(stopped.body.error.code).toBe('REQUEST_REJECTED');
    expect(stopped.headers['access-control-allow-origin']).toBe(ORIGIN);
    expect((await request(server).get('/health')).status).not.toBe(429);
    await app.close();
  });
});
