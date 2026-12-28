'use client';

import TimeField from '@/core/components/molecules/time-field';
import { hourAfter } from '@/core/clock-time';
import { useState } from 'react';
import Field from '@/core/components/molecules/field';
import RepeatPicker from '@/core/components/organisms/repeat-picker';
import type { RepeatRule } from '@/core/repeat-rule';
import type { GroupShows, GroupUnchecks } from '@/features/tasks/entities/group-schedule';

type GroupScheduleFieldsProps = {
  idPrefix: string;
  firstDate: string;
  initialShows: GroupShows | null;
  initialUnchecks: GroupUnchecks | null;
};

const DEFAULT_UNCHECK_TIME = '00:00';

const GroupScheduleFields = ({
  idPrefix,
  firstDate,
  initialShows,
  initialUnchecks,
}: GroupScheduleFieldsProps) => {
  const [chosenShowRule, setChosenShowRule] = useState<RepeatRule | null>(
    initialShows?.repeat ?? null,
  );
  const [chosenUncheckRule, setChosenUncheckRule] = useState<RepeatRule | null>(
    initialUnchecks?.repeat ?? null,
  );
  const [windowStart, setWindowStart] = useState(initialShows?.windowStart ?? '');

  return (
    <div className="grid gap-4">
      <div className="grid gap-3 rounded-xl bg-surface p-3.5">
        <RepeatPicker
          idPrefix={`${idPrefix}-shows`}
          name="showRule"
          label="Shows"
          noRepeatLabel="Always"
          firstDate={firstDate}
          initialRule={initialShows?.repeat ?? null}
          onChooseRule={setChosenShowRule}
        />
        {chosenShowRule === null ? (
          <p className="text-xs text-muted-foreground">In Due now every day, all day.</p>
        ) : (
          <fieldset className="grid gap-1.5">
            <legend className="mb-1.5 text-[13px] font-medium text-foreground">Between</legend>
            <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2">
              <TimeField
                id={`${idPrefix}-window-start`}
                name="windowStart"
                label="Shows from"
                value={initialShows?.windowStart ?? ''}
                emptyText="Any time"
                isClearable
                onCommit={setWindowStart}
              />
              <span className="text-sm text-muted-foreground">to</span>
              <TimeField
                id={`${idPrefix}-window-end`}
                name="windowEnd"
                label="Shows until"
                value={initialShows?.windowEnd ?? ''}
                suggestedTime={hourAfter(windowStart)}
                emptyText="Any time"
                isClearable
              />
            </div>
            <p className="text-xs text-muted-foreground">
              Leave empty for all day. An end before the start runs past midnight.
            </p>
          </fieldset>
        )}
      </div>
      <div className="grid gap-3 rounded-xl bg-surface p-3.5">
        <RepeatPicker
          idPrefix={`${idPrefix}-unchecks`}
          name="uncheckRule"
          label="Unchecks"
          noRepeatLabel="Never"
          firstDate={firstDate}
          initialRule={initialUnchecks?.repeat ?? null}
          onChooseRule={setChosenUncheckRule}
        />
        {chosenUncheckRule === null ? (
          <p className="text-xs text-muted-foreground">Ticked tasks stay ticked.</p>
        ) : (
          <Field
            label="At"
            htmlFor={`${idPrefix}-uncheck-time`}
            hint="Every task in the group shows unticked again from this time."
          >
            <TimeField
              id={`${idPrefix}-uncheck-time`}
              name="uncheckTime"
              label="Uncheck time"
              value={initialUnchecks?.time ?? DEFAULT_UNCHECK_TIME}
            />
          </Field>
        )}
      </div>
    </div>
  );
};

export default GroupScheduleFields;
