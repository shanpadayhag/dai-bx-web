import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { CalendarZoneContext } from '@/core/calendar-zone';
import DateField from '@/core/components/molecules/date-field';
import { showPopover } from '@/core/popover';
import PopoverPanel from '@/core/components/molecules/popover-panel';
import TimeField from '@/core/components/molecules/time-field';
import { pickDate, pickTime } from '@/test-support/pick-values';

const renderInForm = (fields: ReactNode, calendarZone = 'America/Los_Angeles') => {
  render(
    <CalendarZoneContext value={calendarZone}>
      <form aria-label="Sample form">{fields}</form>
    </CalendarZoneContext>,
  );
  return (fieldName: string) =>
    new FormData(screen.getByRole<HTMLFormElement>('form')).get(fieldName);
};

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-12-28T03:20:00Z'));
});
afterEach(() => vi.useRealTimers());

describe('the time field', () => {
  test('sends the picked time as HH:MM and shows it in 12-hour time', async () => {
    const user = userEvent.setup();
    const onCommit = vi.fn();
    const formValue = renderInForm(
      <TimeField id="start" name="start" label="Starts" value="09:00" onCommit={onCommit} />,
    );
    const startsField = screen.getByRole('button', { name: 'Starts, 9:00 AM' });

    await pickTime(user, startsField, '18:30');

    expect(formValue('start')).toBe('18:30');
    expect(screen.getByRole('button', { name: 'Starts, 6:30 PM' })).toHaveFocus();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(onCommit).toHaveBeenCalledExactlyOnceWith('18:30');
  });

  test('Cancel and Esc keep the value, and Clear empties it', async () => {
    const user = userEvent.setup();
    const formValue = renderInForm(
      <TimeField id="due" name="due" label="Due time" value="09:07" isClearable />,
    );
    const dueField = screen.getByRole('button', { name: 'Due time, 9:07 AM' });

    await user.click(dueField);
    await user.keyboard('5');
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(formValue('due')).toBe('09:07');
    expect(dueField).toHaveFocus();

    await user.click(dueField);
    await user.keyboard('p{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(formValue('due')).toBe('09:07');

    await user.click(screen.getByRole('button', { name: 'Clear due time' }));
    expect(formValue('due')).toBe('');
    expect(screen.getByRole('button', { name: 'Due time, No time' })).toHaveFocus();
    expect(screen.queryByRole('button', { name: 'Clear due time' })).not.toBeInTheDocument();
  });

  test('an empty field opens at its suggested time, or the next full hour in the calendar’s zone', async () => {
    const user = userEvent.setup();
    renderInForm(
      <>
        <TimeField id="end" label="Ends" value="" suggestedTime="14:15" />
        <TimeField id="due" label="Due time" value="" />
      </>,
      'Asia/Manila',
    );

    await user.click(screen.getByRole('button', { name: 'Ends, No time' }));
    expect(screen.getByRole('button', { name: 'Hour, 2' })).toHaveFocus();
    expect(screen.getByRole('button', { name: 'Minute, 15' })).toBeInTheDocument();
    await user.keyboard('{Escape}');

    await user.click(screen.getByRole('button', { name: 'Due time, No time' }));
    expect(screen.getByRole('button', { name: 'Hour, 12' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Minute, 00' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'PM' })).toBeChecked();
  });

  test('a new value from the parent replaces the shown one', async () => {
    const { rerender } = render(<TimeField id="start" label="Starts" value="09:00" />);

    rerender(<TimeField id="start" label="Starts" value="10:00" />);

    expect(screen.getByRole('button', { name: 'Starts, 10:00 AM' })).toBeInTheDocument();
  });
});

describe('the date field', () => {
  test('sends the picked day as YYYY-MM-DD and closes', async () => {
    const user = userEvent.setup();
    const formValue = renderInForm(
      <DateField id="due" name="due" label="Due date" value="2026-12-27" />,
    );

    await pickDate(
      user,
      screen.getByRole('button', { name: 'Due date, Sun 27 Dec' }),
      '2027-02-03',
    );

    expect(formValue('due')).toBe('2027-02-03');
    expect(screen.getByRole('button', { name: 'Due date, Wed 3 Feb 2027' })).toHaveFocus();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  test.each([
    ['America/Los_Angeles', '2026-12-27', '2026-12-28', '2026-12-28'],
    ['Asia/Manila', '2026-12-28', '2026-12-29', '2027-01-04'],
  ])(
    'the shortcuts follow the calendar’s zone, %s',
    async (calendarZone, today, tomorrow, monday) => {
      const user = userEvent.setup();
      const formValue = renderInForm(
        <DateField id="due" name="due" label="Due date" value="" isClearable />,
        calendarZone,
      );
      for (const [shortcutName, expectedDate] of [
        ['Today', today],
        ['Tomorrow', tomorrow],
        ['Next Monday', monday],
      ] as const) {
        await user.click(screen.getByRole('button', { name: /^Due date/ }));
        await user.click(await screen.findByRole('button', { name: shortcutName }));
        expect(formValue('due')).toBe(expectedDate);
      }

      await user.click(screen.getByRole('button', { name: 'Clear due date' }));
      expect(formValue('due')).toBe('');
    },
  );

  test('weeks start on Monday, six always show, and the keys move and pick', async () => {
    const user = userEvent.setup();
    const formValue = renderInForm(
      <DateField id="due" name="due" label="Due date" value="2027-02-10" />,
    );
    const dueField = screen.getByRole('button', { name: /^Due date/ });

    await user.click(dueField);
    const monthGrid = await screen.findByRole('grid');
    expect(within(monthGrid).getAllByText(/^(Mo|Tu|We|Th|Fr|Sa|Su)$/)[0]).toHaveTextContent('Mo');
    expect(monthGrid.querySelectorAll('[data-day]')).toHaveLength(42);
    await waitFor(() =>
      expect(within(monthGrid).getByRole('button', { name: /February 10th/ })).toHaveFocus(),
    );

    await user.keyboard('{ArrowRight}{ArrowDown}');
    await waitFor(() =>
      expect(screen.getByRole('button', { name: /February 18th/ })).toHaveFocus(),
    );
    await user.keyboard('{PageDown}');
    await waitFor(() => expect(screen.getByRole('button', { name: /March 18th/ })).toHaveFocus());
    await user.keyboard('{PageUp}');
    await waitFor(() =>
      expect(screen.getByRole('button', { name: /February 18th/ })).toHaveFocus(),
    );
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(formValue('due')).toBe('2027-02-10');

    await user.click(dueField);
    await waitFor(() =>
      expect(screen.getByRole('button', { name: /February 10th/ })).toHaveFocus(),
    );
    await user.keyboard('{ArrowLeft}{Enter}');
    expect(formValue('due')).toBe('2027-02-09');
  });

  test('closing a picker inside a dialog leaves the dialog open', async () => {
    const user = userEvent.setup();
    render(
      <PopoverPanel id="sample-dialog" label="Edit the card">
        <DateField id="due" label="Due date" value="2027-02-10" />
        <TimeField id="time" label="Due time" value="09:00" />
      </PopoverPanel>,
    );
    showPopover('sample-dialog');
    const cardDialog = screen.getByRole('dialog', { name: 'Edit the card' });

    await user.click(within(cardDialog).getByRole('button', { name: /^Due date/ }));
    const datePanel = await within(cardDialog).findByRole('dialog', { name: 'Choose due date' });
    await within(datePanel).findByRole('grid');
    await user.keyboard('{Escape}');
    expect(datePanel).not.toBeInTheDocument();
    expect(cardDialog).toBeVisible();
    expect(within(cardDialog).getByRole('button', { name: /^Due date/ })).toHaveFocus();

    await user.click(within(cardDialog).getByRole('button', { name: /^Due time/ }));
    await user.keyboard('{Escape}');
    expect(cardDialog).toBeVisible();
    expect(within(cardDialog).getByRole('button', { name: /^Due time/ })).toHaveFocus();
  });
});
