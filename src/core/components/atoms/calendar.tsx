'use client';

import { ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { DayPicker } from 'react-day-picker';
import { calendarDateOf, noonOf } from '@/core/calendar-date';

type CalendarProps = {
  selectedDate: string;
  todayDate: string;
  onSelectDate: (calendarDate: string) => void;
};

const YEARS_AROUND = 10;
const WEEKDAY_NAMES = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

const chevronIcons = {
  left: ChevronLeft,
  right: ChevronRight,
  up: ChevronDown,
  down: ChevronDown,
} as const;

const navButtonClassName =
  'inline-flex size-11 items-center justify-center rounded-[10px] text-muted-foreground transition-colors duration-150 hover:bg-surface-strong hover:text-foreground aria-disabled:opacity-40 [&_svg]:size-4';

const Calendar = ({ selectedDate, todayDate, onSelectDate }: CalendarProps) => {
  const selectedDay = selectedDate === '' ? undefined : noonOf(selectedDate);
  const today = noonOf(todayDate);
  const shownYears = [today.getFullYear(), (selectedDay ?? today).getFullYear()];

  return (
    <DayPicker
      autoFocus
      required
      mode="single"
      weekStartsOn={1}
      fixedWeeks
      showOutsideDays
      captionLayout="dropdown"
      startMonth={new Date(Math.min(...shownYears) - YEARS_AROUND, 0)}
      endMonth={new Date(Math.max(...shownYears) + YEARS_AROUND, 11)}
      defaultMonth={selectedDay ?? today}
      today={today}
      selected={selectedDay}
      onSelect={(chosenDay) => onSelectDate(calendarDateOf(chosenDay))}
      labels={{ labelMonthDropdown: () => 'Month', labelYearDropdown: () => 'Year' }}
      components={{
        Chevron: ({ orientation = 'left' }) => {
          const ChevronIcon = chevronIcons[orientation];
          return <ChevronIcon aria-hidden="true" />;
        },
      }}
      classNames={{
        months: 'relative',
        nav: 'absolute top-0 right-0 z-10 flex',
        button_previous: navButtonClassName,
        button_next: navButtonClassName,
        month_caption: 'flex h-11 items-center pr-[88px]',
        dropdowns: 'flex items-center gap-1',
        dropdown_root:
          'relative inline-flex h-11 items-center rounded-[10px] px-2.5 text-sm font-medium text-foreground hover:bg-surface-strong has-focus-visible:ring-4 has-focus-visible:ring-primary/20',
        dropdown: 'absolute inset-0 cursor-pointer opacity-0',
        caption_label:
          'inline-flex items-center gap-1 [&_svg]:size-3.5 [&_svg]:text-muted-foreground',
        month_grid: 'w-full table-fixed border-collapse',
        weekday: 'h-7 p-0 text-center text-xs font-normal text-muted-foreground',
        day: 'group/day h-11 p-0 text-center',
        day_button:
          'relative isolate grid h-11 w-full cursor-pointer place-items-center text-sm tabular-nums before:absolute before:top-1/2 before:left-1/2 before:-z-10 before:size-9 before:-translate-1/2 before:rounded-full before:transition-colors before:duration-150 group-data-today/day:font-semibold group-[[data-today]:not([data-selected])]/day:text-primary group-data-today/day:before:ring-1 group-data-today/day:before:ring-primary/50 group-[:not([data-selected])]/day:hover:before:bg-surface-strong focus-visible:outline-none focus-visible:before:ring-2 focus-visible:before:ring-primary group-data-selected/day:font-medium group-data-selected/day:text-primary-foreground group-data-selected/day:before:bg-primary',
        outside: 'text-muted-foreground/60',
      }}
      formatters={{ formatWeekdayName: (weekday) => WEEKDAY_NAMES[weekday.getDay()] ?? '' }}
    />
  );
};

export default Calendar;
