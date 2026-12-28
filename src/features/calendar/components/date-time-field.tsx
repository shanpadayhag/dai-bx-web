import type { MinuteStep } from '@/core/clock-time';
import DateField from '@/core/components/molecules/date-field';
import Field from '@/core/components/molecules/field';
import TimeField from '@/core/components/molecules/time-field';
import { wallClockInZone } from '@/core/zoned-time';

type DateTimeFieldProps = {
  label: string;
  idPrefix: string;
  moment: Date | null;
  timeZone: string;
  minuteStep?: MinuteStep;
  suggestedTime?: string;
  onChangeDate?: (dateValue: string) => void;
  onChangeTime?: (timeValue: string) => void;
};

const DateTimeField = ({
  label,
  idPrefix,
  moment,
  timeZone,
  minuteStep = 1,
  suggestedTime,
  onChangeDate,
  onChangeTime,
}: DateTimeFieldProps) => {
  const [dateValue = '', timeValue = ''] =
    moment === null ? [] : wallClockInZone(moment, timeZone).split('T');
  return (
    <Field label={label} htmlFor={`${idPrefix}-day`}>
      <div className="@container">
        <div className="grid gap-2 @[20rem]:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
          <DateField
            id={`${idPrefix}-day`}
            name={`${idPrefix}-day`}
            label={`${label} date`}
            value={dateValue}
            onCommit={onChangeDate}
          />
          <TimeField
            id={`${idPrefix}-time`}
            name={`${idPrefix}-time`}
            label={`${label} time`}
            value={timeValue}
            minuteStep={minuteStep}
            suggestedTime={suggestedTime}
            onCommit={onChangeTime}
          />
        </div>
      </div>
    </Field>
  );
};

export default DateTimeField;
