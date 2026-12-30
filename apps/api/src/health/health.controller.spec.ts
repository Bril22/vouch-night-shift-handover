import { ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { HealthController } from './health.controller.js';

const check = (settings: Record<string, string>) =>
  new HealthController(new ConfigService(settings)).check();

describe('HealthController', () => {
  beforeEach(() => {
    vi.stubEnv('ANTHROPIC_API_KEY', undefined);
    vi.stubEnv('ANTHROPIC_AUTH_TOKEN', undefined);
  });
  afterEach(() => vi.unstubAllEnvs());

  it('is healthy only when the model can be called', () => {
    expect(check({ ANTHROPIC_API_KEY: 'test' })).toEqual({ status: 'ok' });
    expect(() => check({})).toThrow(ServiceUnavailableException);
  });
});
