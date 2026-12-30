import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { setupApp } from '../src/app.setup.js';
import { GenerationFailedError, NightReader } from '../src/handover/interpreter/night-reader.js';
import { SampleReader } from './sample-reader.js';
import { sampleRequest } from './sample.js';

describe('POST /handover', () => {
  let app: NestExpressApplication;
  const reader = new SampleReader();

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(NightReader)
      .useValue(reader)
      .compile();
    app = module.createNestApplication<NestExpressApplication>({
      bodyParser: false,
      logger: false,
    });
    setupApp(app, 'http://localhost:3000');
    await app.init();
  });

  afterEach(() => vi.restoreAllMocks());
  afterAll(() => app.close());

  const post = (body: string | object) =>
    request(app.getHttpServer()).post('/handover').type('json').send(body);

  it('returns a handover with evidence', async () => {
    const response = await post(sampleRequest('2026-05-30')).expect(200);
    expect(response.body).toMatchObject({ morningDate: '2026-05-30', warnings: [] });
    expect(response.body.items).toHaveLength(20);
    expect(response.body.requestId).toBe(response.headers['x-request-id']);
  });

  it('still matches the response the page is tested with', async () => {
    const { body } = await post(sampleRequest('2026-05-30'));
    await expect(
      `${JSON.stringify({ ...body, requestId: 'request-1' }, null, 2)}\n`,
    ).toMatchFileSnapshot('../../web/test/fixtures/handover.json');
  });

  it('warns about an empty feed', async () => {
    const response = await post({ ...sampleRequest('2026-05-30'), events: [], proseText: '' });
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      items: [],
      sources: {},
      warnings: ['No input received; verify the feed.'],
    });
  });

  it.each([
    ['malformed JSON', '{"hotel":'],
    ['an impossible date', { ...sampleRequest('2026-02-30') }],
    ['events of the wrong type', { ...sampleRequest('2026-05-30'), events: 'none' }],
    ['an empty body', {}],
  ])('answers 400 to %s', async (_name, body) => {
    const response = await post(body).expect(400);
    expect(response.body.error.code).toBe('INVALID_INPUT');
    expect(response.body.requestId).toEqual(expect.any(String));
    expect(response.body.items).toBeUndefined();
  });

  it('answers 502 when the logs cannot be read', async () => {
    vi.spyOn(reader, 'read').mockRejectedValue(new GenerationFailedError('model timed out'));
    const response = await post(sampleRequest('2026-05-30')).expect(502);
    expect(response.body.error.code).toBe('GENERATION_FAILED');
    expect(response.body.items).toBeUndefined();
  });
});
