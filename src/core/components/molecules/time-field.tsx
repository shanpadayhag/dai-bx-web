'use client';

import { Clock } from 'lucide-react';
import { useState } from 'react';
import useCalendarZone from '@/core/calendar-zone';
import { formatClockTime, padTwo, type MinuteStep } from '@/core/clock-time';
import ClockDial from '@/core/components/molecules/clock-dial';
import PickerButton from '@/core/components/molecules/picker-button';
import PickerPanel from '@/core/components/molecules/picker-panel';
import useFieldValue from '@/core/use-field-value';
import usePicker from '@/core/use-picker';
import { partsInZone } from '@/core/zoned-time';

type TimeFieldProps = {
  id: string;
  name?: string;
  label: string;
  value: string;
  minuteStep?: MinuteStep;
  isClearable?: boolean;
  isDisabled?: boolean;
  suggestedTime?: string;
  emptyText?: string;
  onCommit?: (clockTime: string) => void;
};

const TimeField = ({
  id,
  name,
  label,
  value,
  minuteStep = 5,
  isClearable = false,
  isDisabled = false,
  suggestedTime = '',
  emptyText = 'No time',
  onCommit,
}: TimeFieldProps) => {
  const calendarZone = useCalendarZone();
  const { shownValue, commitValue } = useFieldValue(value, onCommit);
  const [openingTime, setOpeningTime] = useState('');
  const { isPickerOpen, fieldRef, closePicker, handleDismiss, handleFieldPress, handleFieldClick } =
    usePicker();

  const handleOpen = () => {
    const nextFullHour = `${padTwo((partsInZone(new Date(), calendarZone).hour + 1) % 24)}:00`;
    setOpeningTime(shownValue || suggestedTime || nextFullHour);
    handleFieldClick();
  };

  return (
    <>
      {name === undefined ? null : <input type="hidden" name={name} value={shownValue} />}
      <PickerButton
        ref={fieldRef}
        id={id}
        label={label}
        valueText={shownValue === '' ? emptyText : formatClockTime(shownValue)}
        isEmpty={shownValue === ''}
        isOpen={isPickerOpen}
        isDisabled={isDisabled}
        icon={<Clock />}
        onPress={handleFieldPress}
        onClick={handleOpen}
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
          className="sm:w-[328px]"
          onDismiss={handleDismiss}
        >
          <ClockDial
            initialTime={openingTime}
            minuteStep={minuteStep}
            onAccept={(clockTime) => {
              commitValue(clockTime);
              closePicker();
            }}
            onCancel={closePicker}
          />
        </PickerPanel>
      ) : null}
    </>
  );
};

export default TimeField;
