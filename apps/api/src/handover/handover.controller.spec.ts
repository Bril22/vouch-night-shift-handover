import { sampleRequest } from '../../test/sample.js';
import type { RequestWithId } from '../common/request-id.middleware.js';
import { HandoverController } from './handover.controller.js';
import type { HandoverService } from './handover.service.js';

describe('HandoverController', () => {
  it('passes the body and the request ID to the service', async () => {
    const generate = vi.fn().mockResolvedValue({ items: [] });
    const controller = new HandoverController({ generate } as unknown as HandoverService);
    const body = sampleRequest('2026-05-30');
    await controller.generate(body, { id: 'request-1' } as RequestWithId);
    expect(generate).toHaveBeenCalledWith(body, 'request-1');
  });
});
