'use client';

import { CalendarDays } from 'lucide-react';
import dynamic from 'next/dynamic';
import { dateShortcuts, formatCalendarDate } from '@/core/calendar-date';
import useCalendarZone from '@/core/calendar-zone';
import CalendarSkeleton from '@/core/components/atoms/calendar-skeleton';
import PickerButton from '@/core/components/molecules/picker-button';
import PickerPanel from '@/core/components/molecules/picker-panel';
import useFieldValue from '@/core/use-field-value';
import usePicker from '@/core/use-picker';
import { partsInZone } from '@/core/zoned-time';

type DateFieldProps = {
  id: string;
  name?: string;
  label: string;
  value: string;
  isClearable?: boolean;
  isDisabled?: boolean;
  isInvalid?: boolean;
  emptyText?: string;
  onCommit?: (calendarDate: string) => void;
};

const Calendar = dynamic(() => import('@/core/components/atoms/calendar'), {
  loading: () => <CalendarSkeleton />,
});

const DateField = ({
  id,
  name,
  label,
  value,
  isClearable = false,
  isDisabled = false,
  isInvalid = false,
  emptyText = 'No date',
  onCommit,
}: DateFieldProps) => {
  const calendarZone = useCalendarZone();
  const { shownValue, commitValue } = useFieldValue(value, onCommit);
  const { isPickerOpen, fieldRef, closePicker, handleDismiss, handleFieldPress, handleFieldClick } =
    usePicker();
  const todayDate = partsInZone(new Date(), calendarZone).calendarDate;

  const handlePick = (calendarDate: string) => {
    commitValue(calendarDate);
    closePicker();
  };

  return (
    <>
      {name === undefined ? null : <input type="hidden" name={name} value={shownValue} />}
      <PickerButton
        ref={fieldRef}
        id={id}
        label={label}
        valueText={shownValue === '' ? emptyText : formatCalendarDate(shownValue, todayDate)}
        isEmpty={shownValue === ''}
        isOpen={isPickerOpen}
        isDisabled={isDisabled}
        isInvalid={isInvalid}
        icon={<CalendarDays />}
        onPress={handleFieldPress}
        onClick={handleFieldClick}
        onClear={
          isClearable && shownValue !== '' && !isDisabled
            ? () => {
                commitValue('');
                fieldRef.current?.focus();
              }
            : null
        }
      />
      {isPickerOpen ? (
        <PickerPanel
          label={`Choose ${label.toLowerCase()}`}
          fieldRef={fieldRef}
          className="sm:w-[334px]"
          onDismiss={handleDismiss}
        >
          <div className="p-1.5 sm:p-3">
            <Calendar selectedDate={shownValue} todayDate={todayDate} onSelectDate={handlePick} />
            <div className="mt-1 flex gap-1 border-t border-border pt-1.5">
              {dateShortcuts(todayDate).map((dateShortcut) => (
                <button
                  key={dateShortcut.label}
                  type="button"
                  onClick={() => handlePick(dateShortcut.calendarDate)}
                  className="h-11 flex-1 rounded-[10px] px-1 text-[13px] font-medium whitespace-nowrap text-primary transition-colors duration-150 hover:bg-surface-strong active:bg-surface-strong"
                >
                  {dateShortcut.label}
                </button>
              ))}
            </div>
          </div>
        </PickerPanel>
      ) : null}
    </>
  );
};

export default DateField;
