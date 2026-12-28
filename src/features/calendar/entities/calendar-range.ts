import { WEEKDAYS_IN_ORDER, weekdayOf } from '@/core/repeat-rule';
import { addCalendarDays } from '@/core/zoned-time';

type CalendarRangeDays = 1 | 7;

type CalendarRange = {
  start: string;
  days: CalendarRangeDays;
  timeZone: string;
};

const dayRange = (calendarDate: string, timeZone: string): CalendarRange => ({
  start: calendarDate,
  days: 1,
  timeZone,
});

const weekRange = (calendarDate: string, timeZone: string): CalendarRange => ({
  start: addCalendarDays(calendarDate, -WEEKDAYS_IN_ORDER.indexOf(weekdayOf(calendarDate))),
  days: 7,
  timeZone,
});

const calendarDatesOf = (calendarRange: CalendarRange): string[] =>
  Array.from({ length: calendarRange.days }, (_, dayIndex) =>
    addCalendarDays(calendarRange.start, dayIndex),
  );

const isRangeCovered = (shownRange: CalendarRange | null, wantedRange: CalendarRange): boolean => {
  if (shownRange === null || shownRange.timeZone !== wantedRange.timeZone) return false;
  const shownDates = new Set(calendarDatesOf(shownRange));
  return calendarDatesOf(wantedRange).every((calendarDate) => shownDates.has(calendarDate));
};

export type { CalendarRangeDays };
export { calendarDatesOf, dayRange, isRangeCovered, weekRange };
export default CalendarRange;
