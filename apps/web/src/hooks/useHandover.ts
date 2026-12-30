'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { HandoverRequestError, fetchHandover } from '@/lib/api';
import type { Handover, NightInput } from '@/lib/types';

export type HandoverStatus =
  | { name: 'idle' }
  | { name: 'loading' }
  | { name: 'failed'; message: string; requestId?: string }
  | { name: 'done'; handover: Handover };

export function useHandover(input: NightInput) {
  const [status, setStatus] = useState<HandoverStatus>({ name: 'idle' });
  const current = useRef<AbortController | null>(null);

  useEffect(() => () => current.current?.abort(), []);

  const load = useCallback(
    async (morningDate: string) => {
      current.current?.abort();
      const controller = new AbortController();
      current.current = controller;
      setStatus({ name: 'loading' });

      try {
        const handover = await fetchHandover(input, morningDate, controller.signal);
        if (!controller.signal.aborted) setStatus({ name: 'done', handover });
      } catch (error) {
        if (!controller.signal.aborted) setStatus(toFailed(error));
      }
    },
    [input],
  );

  return { status, load };
}

function toFailed(error: unknown): HandoverStatus {
  if (error instanceof HandoverRequestError) {
    return { name: 'failed', message: error.message, requestId: error.requestId };
  }
  return { name: 'failed', message: 'Something went wrong while loading the handover.' };
}
