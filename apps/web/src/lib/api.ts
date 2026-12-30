import type { Handover, NightInput } from './types';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

export class HandoverRequestError extends Error {
  constructor(
    message: string,
    readonly requestId?: string,
  ) {
    super(message);
    this.name = 'HandoverRequestError';
  }
}

interface FailureBody {
  requestId?: string;
  error?: { message?: string };
}

export async function fetchHandover(
  input: NightInput,
  morningDate: string,
  signal?: AbortSignal,
): Promise<Handover> {
  const response = await send({ ...input, morningDate }, signal);
  if (response.ok) return (await response.json()) as Handover;

  const failure = (await response.json().catch(() => ({}))) as FailureBody;
  throw new HandoverRequestError(
    failure.error?.message ?? `The service answered with status ${response.status}.`,
    failure.requestId,
  );
}

async function send(body: object, signal?: AbortSignal): Promise<Response> {
  try {
    return await fetch(`${API_URL}/handover`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
      signal,
    });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new HandoverRequestError('The handover service could not be reached.');
  }
}
