'use client';

import { type ReactNode, useEffect, useId, useRef } from 'react';

interface Props {
  title: string;
  onClose: () => void;
  children: ReactNode;
}

export function Modal({ title, onClose, children }: Props) {
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const close = () => dialog.current?.close();

  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
  }, []);

  return (
    <dialog
      ref={dialog}
      className="modal"
      aria-labelledby={id}
      onClose={onClose}
      onMouseDown={(event) => event.target === event.currentTarget && close()}
    >
      <div className="modal-head">
        <h2 id={id}>{title}</h2>
        <button type="button" className="button-small" onClick={close}>
          Close
        </button>
      </div>
      <div className="modal-body" tabIndex={0}>
        {children}
      </div>
    </dialog>
  );
}
