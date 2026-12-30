import { describeSource } from '@/lib/labels';
import type { Source } from '@/lib/types';

interface Props {
  refs: string[];
  sources: Record<string, Source>;
}

export function Evidence({ refs, sources }: Props) {
  return (
    <details className="evidence">
      <summary>
        {refs.length === 1 ? 'Show original note' : `Show ${refs.length} original notes`}
      </summary>
      <ol>
        {refs.map((ref) => (
          <li key={ref}>
            <p className="source-meta">
              {ref}
              {sources[ref] && ` · ${describeSource(sources[ref])}`}
            </p>
            <blockquote>{sources[ref]?.text ?? 'The original note is missing.'}</blockquote>
          </li>
        ))}
      </ol>
    </details>
  );
}
