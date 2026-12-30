import {
  type ArgumentsHost,
  BadRequestException,
  InternalServerErrorException,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConflictingEventError } from '../handover/domain/entries.js';
import { GenerationFailedError } from '../handover/interpreter/night-reader.js';
import { ErrorFilter, describeReason, toFailure } from './error.filter.js';

describe('toFailure', () => {
  it('never lets a generation failure look like a quiet night', () => {
    expect(toFailure(new GenerationFailedError('model timed out'))).toMatchObject({
      status: 502,
      code: 'GENERATION_FAILED',
    });
  });

  it('explains invalid input', () => {
    expect(toFailure(new BadRequestException(['morningDate must be a real date']))).toEqual({
      status: 400,
      code: 'INVALID_INPUT',
      message: 'The request body is not valid.',
      details: ['morningDate must be a real date'],
    });
    expect(toFailure(new ConflictingEventError('evt_1'))).toMatchObject({ status: 400 });
    expect(toFailure(new NotFoundException())).toMatchObject({ status: 404 });
  });

  it('says when the service is not ready', () => {
    expect(toFailure(new ServiceUnavailableException('No credentials.'))).toEqual({
      status: 503,
      code: 'NOT_READY',
      message: 'No credentials.',
    });
  });

  it('hides internal details', () => {
    for (const error of [new Error('key sk-123'), new InternalServerErrorException('sk-123')]) {
      expect(toFailure(error)).toEqual({
        status: 500,
        code: 'INTERNAL_ERROR',
        message: 'Something went wrong. Try again.',
      });
    }
  });
});

describe('describeReason', () => {
  it('keeps pieces of the request body out of the logs', () => {
    const parseError = new BadRequestException('Unexpected token, "Mr Osei..." is not valid JSON');
    expect(describeReason(parseError)).toBe('BadRequestException');
    expect(describeReason(new Error('boom'))).toBe('boom');
    expect(describeReason('boom')).toBe('unknown');
  });
});

describe('ErrorFilter', () => {
  it('answers with the request ID and the failure', () => {
    const json = vi.fn();
    const status = vi.fn(() => ({ json }));
    const host = {
      switchToHttp: () => ({
        getRequest: () => ({ id: 'request-1' }),
        getResponse: () => ({ status }),
      }),
    } as unknown as ArgumentsHost;

    new ErrorFilter().catch(new GenerationFailedError('model timed out'), host);
    expect(status).toHaveBeenCalledWith(502);
    expect(json).toHaveBeenCalledWith({
      requestId: 'request-1',
      error: expect.objectContaining({ code: 'GENERATION_FAILED' }),
    });
  });
});
