'use client';

import { type KeyboardEvent, useId, useState } from 'react';
import { moveIndex } from '@/lib/keys';

const STEPS = { ArrowUp: -1, ArrowDown: 1 };
const OPEN_KEYS = ['ArrowUp', 'ArrowDown', 'Enter', ' '];

const showOption = (option: HTMLElement | null) => option?.scrollIntoView({ block: 'nearest' });

interface Props<T extends string> {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}

export function Dropdown<T extends string>({ label, value, options, onChange }: Props<T>) {
  const id = useId();
  const [active, setActive] = useState<number | null>(null);
  const isOpen = active !== null;
  const selected = options.find((option) => option.value === value);

  const open = () => setActive(selected ? options.indexOf(selected) : 0);
  const close = () => setActive(null);
  const choose = (index: number) => {
    close();
    onChange(options[index].value);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (active === null) {
      if (!OPEN_KEYS.includes(event.key)) return;
      open();
    } else if (event.key === 'Enter' || event.key === ' ') {
      choose(active);
    } else if (event.key === 'Escape') {
      close();
    } else {
      const next = moveIndex(event, active, options.length, STEPS);
      if (next === null) return;
      setActive(next);
    }
    event.preventDefault();
  };

  return (
    <div className="field dropdown">
      <span id={`${id}-label`}>{label}</span>
      <button
        type="button"
        role="combobox"
        tabIndex={0}
        className="dropdown-button"
        aria-labelledby={`${id}-label`}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={`${id}-list`}
        aria-activedescendant={isOpen ? `${id}-${active}` : undefined}
        onClick={isOpen ? close : open}
        onKeyDown={onKeyDown}
        onKeyUp={(event) => event.key === ' ' && event.preventDefault()}
        onBlur={close}
      >
        {selected?.label ?? 'Choose'}
      </button>
      {isOpen && (
        <ul id={`${id}-list`} role="listbox" aria-labelledby={`${id}-label`}>
          {options.map((option, index) => (
            <li
              key={option.value}
              id={`${id}-${index}`}
              role="option"
              aria-selected={option.value === value}
              ref={index === active ? showOption : undefined}
              className={index === active ? 'is-active' : undefined}
              onMouseDown={(event) => event.preventDefault()}
              onMouseEnter={() => setActive(index)}
              onClick={() => choose(index)}
            >
              {option.label}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
