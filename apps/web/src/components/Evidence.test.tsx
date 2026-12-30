import { render, screen } from '@testing-library/react';
import { sampleHandover } from '../../test/handover';
import { Evidence } from './Evidence';

const source = sampleHandover.sources.evt_0014;

describe('Evidence', () => {
  it('shows the original text of every source', () => {
    render(<Evidence refs={['evt_0014', 'evt_0007']} sources={sampleHandover.sources} />);
    expect(screen.getByText('Show 2 original notes')).toBeInTheDocument();
    expect(screen.getByText(source.text)).toBeInTheDocument();
    expect(screen.getByText(sampleHandover.sources.evt_0007.text)).toBeInTheDocument();
  });

  it('renders HTML in a note as plain text', () => {
    const text = '<img src=x onerror="alert(1)"><b>leak</b>';
    const { container } = render(<Evidence refs={['a']} sources={{ a: { ...source, text } }} />);
    expect(screen.getByText(text)).toBeInTheDocument();
    expect(container.querySelector('img, b')).toBeNull();
  });

  it('says so when a source is missing', () => {
    render(<Evidence refs={['gone']} sources={{}} />);
    expect(screen.getByText('The original note is missing.')).toBeInTheDocument();
  });
});
