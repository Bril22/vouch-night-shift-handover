import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Badge } from './Badge';
import { ChipGroup } from './ChipGroup';
import { Dropdown } from './Dropdown';
import { Modal } from './Modal';
import { Pagination } from './Pagination';
import { Tabs, focusTab } from './Tabs';

describe('Badge', () => {
  it('carries its meaning in text, not only in color', () => {
    render(<Badge tone="new">New tonight</Badge>);
    expect(screen.getByText('New tonight')).toHaveClass('badge-new');
  });
});

describe('Dropdown', () => {
  const onChange = vi.fn();
  const options = ['First', 'Second', 'Third'].map((label) => ({ value: label, label }));
  const button = () => screen.getByRole('combobox', { name: 'Pick' });

  beforeEach(() => {
    onChange.mockReset();
    render(<Dropdown label="Pick" value="Second" options={options} onChange={onChange} />);
  });

  it('shows the choice, and reports a clicked option', async () => {
    expect(button()).toHaveTextContent('Second');
    expect(button()).toHaveAttribute('tabindex', '0');
    await userEvent.click(button());
    expect(screen.getByRole('option', { name: 'Second' })).toHaveAttribute('aria-selected', 'true');
    await userEvent.click(screen.getByRole('option', { name: 'Third' }));
    expect(onChange).toHaveBeenCalledExactlyOnceWith('Third');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  it.each(['{Enter}', ' '])('works with the keyboard alone, using "%s"', async (key) => {
    await userEvent.tab();
    await userEvent.keyboard(`${key}{ArrowUp}`);
    const first = screen.getByRole('option', { name: 'First' });
    expect(button()).toHaveAttribute('aria-activedescendant', first.id);
    await userEvent.keyboard(key);
    expect(onChange).toHaveBeenCalledExactlyOnceWith('First');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('keeps the active option in view in a long list', async () => {
    const scroll = vi.spyOn(Element.prototype, 'scrollIntoView');
    await userEvent.click(button());
    scroll.mockClear();
    await userEvent.keyboard('{ArrowDown}');
    expect(scroll.mock.contexts).toEqual([screen.getByRole('option', { name: 'Third' })]);
    scroll.mockRestore();
  });

  it('closes without a choice on Escape and when the focus leaves', async () => {
    await userEvent.click(button());
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    await userEvent.click(button());
    await userEvent.click(document.body);
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(onChange).not.toHaveBeenCalled();
  });
});

describe('Tabs', () => {
  const onSelect = vi.fn();

  beforeEach(() => {
    onSelect.mockReset();
    const tabs = [
      { id: 'a', label: 'First', count: 5 },
      { id: 'b', label: 'Second', count: 0 },
    ];
    render(
      <Tabs label="Parts" tabs={tabs} selected="a" onSelect={onSelect}>
        Content
      </Tabs>,
    );
  });

  it('names every tab with its count, and the panel after its tab', () => {
    const tabs = within(screen.getByRole('tablist', { name: 'Parts' })).getAllByRole('tab');
    expect(tabs.map((tab) => tab.textContent)).toEqual(['First 5', 'Second 0']);
    expect(tabs.map((tab) => tab.tabIndex)).toEqual([0, -1]);
    expect(screen.getByRole('tab', { selected: true })).toHaveTextContent('First');
    expect(screen.getByRole('tabpanel', { name: 'First 5' })).toHaveTextContent('Content');
  });

  it('opens a tab with a click or an arrow key', async () => {
    await userEvent.click(screen.getByRole('tab', { name: 'Second 0' }));
    expect(onSelect).toHaveBeenLastCalledWith('b');
    screen.getByRole('tab', { name: 'First 5' }).focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(onSelect).toHaveBeenCalledTimes(2);
    expect(screen.getByRole('tab', { name: 'Second 0' })).toHaveFocus();
  });
});

it('focusTab moves the focus to a tab', () => {
  render(
    <Tabs
      label="Parts"
      tabs={[{ id: 'a', label: 'First', count: 1 }]}
      selected="a"
      onSelect={vi.fn()}
    >
      Content
    </Tabs>,
  );
  focusTab('a');
  expect(screen.getByRole('tab', { name: 'First 1' })).toHaveFocus();
});

describe('Modal', () => {
  const onClose = vi.fn();

  beforeEach(() => {
    onClose.mockReset();
    render(
      <Modal title="Original note" onClose={onClose}>
        <p>Text</p>
      </Modal>,
    );
  });

  it('opens with its title and content', () => {
    expect(screen.getByRole('dialog', { name: 'Original note' })).toHaveTextContent('Text');
  });

  it('closes with the button or a click beside it, not with a click inside', async () => {
    await userEvent.click(screen.getByText('Text'));
    expect(onClose).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('closes with a click beside it, not when selected text is released there', async () => {
    const dialog = screen.getByRole('dialog');
    await userEvent.pointer([
      { keys: '[MouseLeft>]', target: screen.getByText('Text') },
      { keys: '[/MouseLeft]', target: dialog },
    ]);
    expect(onClose).not.toHaveBeenCalled();
    await userEvent.click(dialog);
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

describe('ChipGroup', () => {
  it('marks the chosen option and reports another', async () => {
    const onChange = vi.fn();
    const options = [
      { value: 'all', label: 'All', count: 3 },
      { value: 'new', label: 'New', count: 1 },
    ];
    render(<ChipGroup label="Status" value="all" options={options} onChange={onChange} />);
    const group = within(screen.getByRole('group', { name: 'Status' }));
    expect(group.getByRole('button', { pressed: true })).toHaveTextContent('All 3');
    await userEvent.click(group.getByRole('button', { name: 'New 1' }));
    expect(onChange).toHaveBeenCalledWith('new');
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
