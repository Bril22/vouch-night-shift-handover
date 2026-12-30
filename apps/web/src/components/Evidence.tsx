import { describeSource } from '@/lib/labels';
import type { HandoverItem, Source } from '@/lib/types';

interface Props {
  item: Pick<HandoverItem, 'refs' | 'history'>;
  sources: Record<string, Source>;
}

export function Evidence({ item: { refs, history }, sources }: Props) {
  return (
    <details className="evidence">
      <summary>
        {refs.length === 1 ? 'Show original note' : `Show ${refs.length} original notes`}
      </summary>
      <ol>
        {refs.map((ref) => {
          const source = sources[ref];
          const readings = history.filter((line) => line.ref === ref && line.text !== source?.text);
          return (
            <li key={ref}>
              <p className="muted">
                {ref}
                {source && ` · ${describeSource(source)}`}
              </p>
              <blockquote>{source?.text ?? 'The original note is missing.'}</blockquote>
              {readings.map(({ text }) => (
                <p key={text} className="reading">
                  Read as: {text}
                </p>
              ))}
            </li>
          );
        })}
      </ol>
    </details>
  );
}
