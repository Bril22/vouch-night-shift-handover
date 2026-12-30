import { HandoverPage } from '@/components/HandoverPage';
import { listMornings } from '@/lib/mornings';
import { loadSampleInput } from '@/lib/sample';

export default async function Page() {
  const input = await loadSampleInput();
  return <HandoverPage input={input} mornings={listMornings(input.events, input.hotel.timezone)} />;
}
