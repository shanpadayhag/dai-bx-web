import TimeField from '@/core/components/molecules/time-field';
import Switch from '@/core/components/atoms/switch';
import SettingRow from '@/features/settings/components/setting-row';
import {
  PLANNING_WEEKDAY_NAMES,
  type PlanningDayField,
  type PlanningWeek,
} from '@/features/tracking/entities/planning-hours';

type PlanningHoursSettingProps = {
  planningHours: PlanningWeek | null;
  resetCount: number;
  onToggleSameAsWorkingHours: () => void;
  onToggleDayOff: (dayIndex: number) => void;
  onCommitDayTime: (dayIndex: number, dayField: PlanningDayField, clockText: string) => void;
};

const PlanningHoursSetting = ({
  planningHours,
  resetCount,
  onToggleSameAsWorkingHours,
  onToggleDayOff,
  onCommitDayTime,
}: PlanningHoursSettingProps) => (
  <div className="grid gap-4 border-t border-border pt-5">
    <SettingRow
      title="Plan in my working hours"
      description="Plan puts tasks only inside these hours. Turn this off to set each day."
      control={
        <Switch
          isOn={planningHours === null}
          label="Plan in my working hours"
          onToggle={onToggleSameAsWorkingHours}
        />
      }
    />
    {planningHours === null ? null : (
      <ul className="grid gap-1" aria-label="Planning hours">
        {PLANNING_WEEKDAY_NAMES.map((weekdayName, dayIndex) => {
          const planningDay = planningHours[dayIndex] ?? null;
          return (
            <li
              key={weekdayName}
              className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-[10px] py-1.5 sm:grid-cols-[7.5rem_auto_minmax(0,1fr)]"
            >
              <span className="text-sm font-medium text-foreground">{weekdayName}</span>
              <Switch
                isOn={planningDay !== null}
                label={`Plan on ${weekdayName}`}
                onToggle={() => onToggleDayOff(dayIndex)}
              />
              {planningDay === null ? (
                <span className="text-sm text-muted-foreground">Off</span>
              ) : (
                <span className="col-span-full grid min-w-0 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 sm:col-span-1">
                  <TimeField
                    key={`${planningDay.start}-${resetCount}`}
                    id={`planning-${dayIndex}-start`}
                    label={`${weekdayName} starts`}
                    value={planningDay.start}
                    minuteStep={1}
                    onCommit={(clockTime) => onCommitDayTime(dayIndex, 'start', clockTime)}
                  />
                  <span className="text-sm text-muted-foreground">to</span>
                  <TimeField
                    key={`${planningDay.end}-${resetCount}`}
                    id={`planning-${dayIndex}-end`}
                    label={`${weekdayName} ends`}
                    value={planningDay.end}
                    minuteStep={1}
                    onCommit={(clockTime) => onCommitDayTime(dayIndex, 'end', clockTime)}
                  />
                </span>
              )}
            </li>
          );
        })}
      </ul>
    )}
  </div>
);

export default PlanningHoursSetting;
