import { screen, within } from '@testing-library/react';
import type { UserEvent } from '@testing-library/user-event';

export const pickTime = async (user: UserEvent, timeButton: HTMLElement, clockTime: string) => {
  const [hourText = '', minuteText = ''] = clockTime.split(':');
  await user.click(timeButton);
  await user.keyboard(`${hourText}${minuteText}${Number(hourText) < 12 ? 'a' : 'p'}{Enter}`);
};

export const pickDate = async (user: UserEvent, dateButton: HTMLElement, calendarDate: string) => {
  const [yearText = '', monthText = ''] = calendarDate.split('-');
  await user.click(dateButton);
  const pickerPanel = await screen.findByRole('dialog', { name: /^Choose /, hidden: true });
  await user.selectOptions(await within(pickerPanel).findByLabelText('Year'), yearText);
  await user.selectOptions(
    within(pickerPanel).getByLabelText('Month'),
    String(Number(monthText) - 1),
  );
  const dayButton = pickerPanel.querySelector<HTMLElement>(`[data-day="${calendarDate}"] button`);
  if (dayButton === null) throw new Error(`The calendar doesn't show ${calendarDate}`);
  await user.click(dayButton);
};
