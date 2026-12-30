'use client';

import { useState } from 'react';
import { describeSource } from '@/lib/labels';
import type { HandoverItem, Source } from '@/lib/types';
import { Modal } from './ui/Modal';

interface Props {
  item: Pick<HandoverItem, 'refs' | 'history'>;
  sources: Record<string, Source>;
}

export function Evidence({ item: { refs, history }, sources }: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const title = refs.length === 1 ? 'Original note' : `${refs.length} original notes`;

  return (
    <>
      <button
        type="button"
        className="button-small"
        aria-haspopup="dialog"
        onClick={() => setIsOpen(true)}
      >
        Show {title.toLowerCase()}
      </button>
      {isOpen && (
        <Modal title={title} onClose={() => setIsOpen(false)}>
          <ol className="notes">
            {refs.map((ref) => {
              const source = sources[ref];
              const readings = history.filter(
                (line) => line.ref === ref && line.text !== source?.text,
              );
              return (
                <li key={ref}>
                  <p className="muted">
                    {ref}
                    {source && ` · ${describeSource(source)}`}
                  </p>
                  <blockquote>{source?.text ?? 'The original note is missing.'}</blockquote>
                  {readings.map(({ text }) => (
                    <p key={text}>Read as: {text}</p>
                  ))}
                </li>
              );
            })}
          </ol>
        </Modal>
      )}
    </>
  );
}
