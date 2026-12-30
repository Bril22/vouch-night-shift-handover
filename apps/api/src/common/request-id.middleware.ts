import { randomUUID } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';

export interface RequestWithId extends Request {
  id: string;
}

export function requestId(request: Request, response: Response, next: NextFunction): void {
  const id = randomUUID();
  (request as RequestWithId).id = id;
  response.setHeader('x-request-id', id);
  next();
}
