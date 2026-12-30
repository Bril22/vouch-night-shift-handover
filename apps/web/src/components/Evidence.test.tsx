import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { sampleHandover } from '../../test/handover';
import { Evidence } from './Evidence';

const { items, sources } = sampleHandover;
const itemFor = (id: string) => items.find((item) => item.id === id)!;
const open = () => userEvent.click(screen.getByRole('button', { name: /^Show/ }));

describe('Evidence', () => {
  it('opens the original text of every source, and closes again', async () => {
    const deposit = itemFor('deposit-309');
    render(<Evidence item={deposit} sources={sources} />);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Show 3 original notes' }));
    expect(screen.getByRole('dialog', { name: '3 original notes' })).toBeVisible();
    for (const ref of deposit.refs) expect(screen.getByText(sources[ref].text)).toBeVisible();
    await userEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('puts the English reading under a note in another language', async () => {
    render(<Evidence item={itemFor('locked_belongings-208')} sources={sources} />);
    await open();
    expect(screen.getByText(/保险箱/)).toBeVisible();
    expect(screen.getByText(/^Read as: The room safe will not open/)).toBeVisible();
  });

  it('renders HTML in a note as plain text', async () => {
    const text = '<img src=x onerror="alert(1)"><b>leak</b>';
    const { container } = render(
      <Evidence
        item={{ refs: ['a'], history: [{ ref: 'a', morning: '2026-05-30', text }] }}
        sources={{ a: { ...sources.evt_0014, text } }}
      />,
    );
    await open();
    expect(screen.getByText(text)).toBeVisible();
    expect(container.querySelector('img, b')).toBeNull();
  });

  it('says so when a source is missing', async () => {
    render(<Evidence item={{ refs: ['gone'], history: [] }} sources={{}} />);
    await open();
    expect(screen.getByText('The original note is missing.')).toBeVisible();
  });
});
