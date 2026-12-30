import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Badge } from './Badge';
import { Pagination } from './Pagination';
import { SelectField } from './SelectField';

describe('Badge', () => {
  it('carries its meaning in text, not only in color', () => {
    render(<Badge tone="act">Act now</Badge>);
    expect(screen.getByText('Act now')).toHaveClass('badge-act');
  });
});

describe('SelectField', () => {
  it('reports the chosen value', async () => {
    const onChange = vi.fn();
    const options = [
      { value: 'a', label: 'First' },
      { value: 'b', label: 'Second' },
    ];
    render(<SelectField label="Pick" value="a" options={options} onChange={onChange} />);
    await userEvent.selectOptions(screen.getByLabelText('Pick'), 'Second');
    expect(onChange).toHaveBeenCalledWith('b');
  });
});

describe('Pagination', () => {
  it('moves between pages and stops at the ends', async () => {
    const onChange = vi.fn();
    const { rerender } = render(<Pagination page={1} pageCount={2} onChange={onChange} />);
    expect(screen.getByRole('button', { name: 'Previous' })).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(onChange).toHaveBeenCalledWith(2);
    rerender(<Pagination page={2} pageCount={2} onChange={onChange} />);
    expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled();
  });

  it('is hidden when one page is enough', () => {
    const { container } = render(<Pagination page={1} pageCount={1} onChange={vi.fn()} />);
    expect(container).toBeEmptyDOMElement();
  });
});
