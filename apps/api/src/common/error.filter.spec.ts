import {
  BadRequestException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { ConflictingEventError } from '../handover/domain/entries.js';
import { GenerationFailedError } from '../handover/interpreter/night-reader.js';
import { describeReason, toFailure } from './error.filter.js';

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
