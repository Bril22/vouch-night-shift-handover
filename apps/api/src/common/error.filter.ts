import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import type { Response } from 'express';
import { ConflictingEventError } from '../handover/domain/entries.js';
import { GenerationFailedError } from '../handover/interpreter/night-reader.js';
import type { FailureDetailDto } from './failure.dto.js';
import type { RequestWithId } from './request-id.middleware.js';

export interface Failure extends FailureDetailDto {
  status: number;
}

export function toFailure(error: unknown): Failure {
  if (error instanceof GenerationFailedError) {
    return {
      status: 502,
      code: 'GENERATION_FAILED',
      message: 'The handover could not be generated. This is not an all clear. Try again.',
    };
  }
  if (error instanceof ConflictingEventError) {
    return { status: 400, code: 'INVALID_INPUT', message: error.message };
  }
  if (error instanceof ServiceUnavailableException) {
    return { status: 503, code: 'NOT_READY', message: error.message };
  }
  if (error instanceof HttpException && error.getStatus() < 500) {
    const status = error.getStatus();
    const body = error.getResponse();
    const reported = typeof body === 'object' && 'message' in body ? body.message : undefined;
    return {
      status,
      code: status === 400 ? 'INVALID_INPUT' : 'REQUEST_REJECTED',
      message: status === 400 ? 'The request body is not valid.' : error.message,
      ...(Array.isArray(reported) && { details: reported as string[] }),
    };
  }
  return { status: 500, code: 'INTERNAL_ERROR', message: 'Something went wrong. Try again.' };
}

export function describeReason(error: unknown): string {
  if (error instanceof HttpException) return error.name;
  return error instanceof Error ? error.message : 'unknown';
}

@Catch()
export class ErrorFilter implements ExceptionFilter {
  private readonly logger = new Logger(ErrorFilter.name);

  catch(error: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const { id: requestId, body } = http.getRequest<RequestWithId>();
    const { status, ...failure } = toFailure(error);
    const { hotel, morningDate } = (body ?? {}) as {
      hotel?: { id?: unknown };
      morningDate?: unknown;
    };

    this.logger.error({
      event: 'request.failed',
      requestId,
      hotelId: hotel?.id,
      morningDate,
      status,
      code: failure.code,
      reason: describeReason(error),
      details: failure.details,
    });
    http.getResponse<Response>().status(status).json({ requestId, error: failure });
  }
}
