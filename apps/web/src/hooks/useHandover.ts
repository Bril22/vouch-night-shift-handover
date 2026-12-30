'use client';

import { useQuery } from '@tanstack/react-query';
import { fetchHandover } from '@/lib/api';
import type { NightInput } from '@/lib/types';

export function useHandover(input: NightInput, morningDate: string) {
  return useQuery({
    queryKey: ['handover', input.hotel.id, morningDate],
    queryFn: ({ signal }) => fetchHandover(input, morningDate, signal),
    enabled: morningDate !== '',
    networkMode: 'always',
    staleTime: Infinity,
    retry: false,
  });
}
