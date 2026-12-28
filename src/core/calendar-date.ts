import { padTwo } from '@/core/clock-time';
import { addCalendarDays, calendarDateTitle } from '@/core/zoned-time';

type DateShortcut = {
  label: string;
  calendarDate: string;
};

const noonOf = (calendarDate: string): Date => new Date(`${calendarDate}T12:00:00`);

const calendarDateOf = (localDay: Date): string =>
  `${String(localDay.getFullYear()).padStart(4, '0')}-${padTwo(localDay.getMonth() + 1)}-${padTwo(localDay.getDate())}`;

const nextMondayAfter = (calendarDate: string): string =>
  addCalendarDays(calendarDate, 7 - ((noonOf(calendarDate).getDay() + 6) % 7));

const dateShortcuts = (todayDate: string): DateShortcut[] => [
  { label: 'Today', calendarDate: todayDate },
  { label: 'Tomorrow', calendarDate: addCalendarDays(todayDate, 1) },
  { label: 'Next Monday', calendarDate: nextMondayAfter(todayDate) },
];

const formatCalendarDate = (calendarDate: string, todayDate: string): string =>
  calendarDateTitle(calendarDate, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    ...(calendarDate.slice(0, 4) === todayDate.slice(0, 4) ? {} : { year: 'numeric' }),
  }).replace(',', '');

export { calendarDateOf, dateShortcuts, formatCalendarDate, noonOf };
