'use client';

import { useState } from 'react';
import { type HandoverStatus, useHandover } from '@/hooks/useHandover';
import { formatMorning } from '@/lib/mornings';
import type { NightInput } from '@/lib/types';
import { HandoverReport } from './HandoverReport';

interface Props {
  input: NightInput;
  mornings: string[];
}

export function HandoverPage({ input, mornings }: Props) {
  const [morning, setMorning] = useState(mornings[0] ?? '');
  const { status, load } = useHandover(input);

  const chooseMorning = (next: string) => {
    setMorning(next);
    void load(next);
  };

  return (
    <main>
      <header>
        <h1>{input.hotel.name}</h1>
        <div className="controls">
          <label htmlFor="morning">Handover for</label>
          <select
            id="morning"
            value={morning}
            onChange={(event) => chooseMorning(event.target.value)}
          >
            {mornings.map((option) => (
              <option key={option} value={option}>
                {formatMorning(option)}
              </option>
            ))}
          </select>
          {status.name === 'idle' && (
            <button type="button" onClick={() => void load(morning)}>
              Show handover
            </button>
          )}
        </div>
      </header>
      <StatusView status={status} onRetry={() => void load(morning)} />
    </main>
  );
}

function StatusView({ status, onRetry }: { status: HandoverStatus; onRetry: () => void }) {
  return (
    <>
      <p role="status" className="status">
        {status.name === 'loading' && 'Reading the night logs. This can take up to a minute.'}
      </p>
      {status.name === 'failed' && (
        <div role="alert" className="failure">
          <p>{status.message}</p>
          {status.requestId && <p className="request-id">Request {status.requestId}</p>}
          <button type="button" onClick={onRetry}>
            Try again
          </button>
        </div>
      )}
      {status.name === 'done' && <HandoverReport handover={status.handover} />}
    </>
  );
}
