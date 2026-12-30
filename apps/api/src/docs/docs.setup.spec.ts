import type { NestExpressApplication } from '@nestjs/platform-express';
import { startApp } from '../../test/app.js';
import { SampleReader } from '../../test/sample-reader.js';
import { ApiFailure } from './api-failure.decorator.js';
import { buildDocument, setupDocs } from './docs.setup.js';

describe('API docs', () => {
  let app: NestExpressApplication;
  beforeAll(async () => {
    app = await startApp(new SampleReader());
  });
  afterAll(() => app.close());

  it('builds a document with the limits of the request', () => {
    const { info, components } = buildDocument(app);
    expect(info.title).toBe('Night-shift handover');
    expect(components?.schemas?.HandoverRequestDto).toMatchObject({
      required: ['hotel', 'events', 'proseText', 'morningDate'],
      properties: { events: { maxItems: 1_000 }, proseText: { maxLength: 100_000 } },
    });
  });

  it('can be set up on an app', () => {
    expect(() => setupDocs(app)).not.toThrow();
  });

  it('documents failures with one shared shape', () => {
    const failure = buildDocument(app).paths['/health'].get?.responses['503'];
    expect(JSON.stringify(failure)).toContain('#/components/schemas/FailureDto');
    expect(ApiFailure(400, 'Bad input')).toEqual(expect.any(Function));
  });
});
