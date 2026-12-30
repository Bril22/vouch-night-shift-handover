'use client';

import { useState } from 'react';
import { useHandover } from '@/hooks/useHandover';
import { HandoverRequestError } from '@/lib/api';
import { formatMorning } from '@/lib/mornings';
import type { NightInput } from '@/lib/types';
import { HandoverReport } from './HandoverReport';
import { HandoverSkeleton } from './HandoverSkeleton';
import { Dropdown } from './ui/Dropdown';

interface Props {
  input: NightInput;
  mornings: string[];
}

export function HandoverPage({ input, mornings }: Props) {
  const [morning, setMorning] = useState(mornings[0] ?? '');
  const { data, error, isFetching, refetch } = useHandover(input, morning);

  return (
    <main>
      <header>
        <div>
          <p className="muted">Night-shift handover</p>
          <h1>{input.hotel.name}</h1>
        </div>
        {mornings.length > 0 && (
          <Dropdown
            label="Morning"
            value={morning}
            options={mornings.map((value) => ({ value, label: formatMorning(value) }))}
            onChange={setMorning}
          />
        )}
      </header>
      {mornings.length === 0 && (
        <p className="notice">There are no nights to show. This is not an all clear.</p>
      )}
      {isFetching && <HandoverSkeleton />}
      {error && !isFetching && <LoadFailure error={error} onRetry={() => void refetch()} />}
      {data && !isFetching && <HandoverReport key={morning} handover={data} />}
    </main>
  );
}

function LoadFailure({ error, onRetry }: { error: Error; onRetry: () => void }) {
  const known = error instanceof HandoverRequestError ? error : null;
  return (
    <div role="alert" className="notice">
      <p>{known?.message ?? 'Something went wrong while loading the handover.'}</p>
      {known?.requestId && <p className="muted">Request {known.requestId}</p>}
      <button type="button" onClick={onRetry}>
        Try again
      </button>
    </div>
  );
}
