import type { Request, Response } from 'express';
import { requestId } from './request-id.middleware.js';

describe('requestId', () => {
  it('gives the request and the response the same new ID', () => {
    const request = {} as Request & { id?: string };
    const setHeader = vi.fn();
    const next = vi.fn();
    requestId(request, { setHeader } as unknown as Response, next);
    expect(request.id).toMatch(/^[0-9a-f-]{36}$/);
    expect(setHeader).toHaveBeenCalledWith('x-request-id', request.id);
    expect(next).toHaveBeenCalledOnce();
  });
});
