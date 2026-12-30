import { render, screen } from '@testing-library/react';
import { sampleHandover } from '../../test/handover';
import { Evidence } from './Evidence';

const { items, sources } = sampleHandover;
const itemFor = (id: string) => items.find((item) => item.id === id)!;

describe('Evidence', () => {
  it('shows the original text of every source', () => {
    const deposit = itemFor('deposit-309');
    render(<Evidence item={deposit} sources={sources} />);
    expect(screen.getByText('Show 3 original notes')).toBeInTheDocument();
    for (const ref of deposit.refs) {
      expect(screen.getByText(sources[ref].text)).toBeInTheDocument();
    }
  });

  it('puts the English reading under a note in another language', () => {
    render(<Evidence item={itemFor('locked_belongings-208')} sources={sources} />);
    expect(screen.getByText(/保险箱/)).toBeInTheDocument();
    expect(screen.getByText(/^Read as: The room safe will not open/)).toBeInTheDocument();
  });

  it('renders HTML in a note as plain text', () => {
    const text = '<img src=x onerror="alert(1)"><b>leak</b>';
    const { container } = render(
      <Evidence
        item={{ refs: ['a'], history: [{ ref: 'a', morning: '2026-05-30', text }] }}
        sources={{ a: { ...sources.evt_0014, text } }}
      />,
    );
    expect(screen.getByText(text)).toBeInTheDocument();
    expect(container.querySelector('img, b')).toBeNull();
  });

  it('says so when a source is missing', () => {
    render(<Evidence item={{ refs: ['gone'], history: [] }} sources={{}} />);
    expect(screen.getByText('The original note is missing.')).toBeInTheDocument();
  });
});
