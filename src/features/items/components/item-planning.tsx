import { useState } from 'react';
import type AppError from '@/core/app-error';
import { hourAfter } from '@/core/clock-time';
import Input from '@/core/components/atoms/input';
import Skeleton from '@/core/components/atoms/skeleton';
import Field from '@/core/components/molecules/field';
import LoadFailed from '@/core/components/molecules/load-failed';
import LoadingStatus from '@/core/components/molecules/loading-status';
import SegmentedControl from '@/core/components/molecules/segmented-control';
import TimeField from '@/core/components/molecules/time-field';
import ItemPart from '@/features/items/components/item-part';
import { formatEstimate } from '@/features/tasks/entities/estimate';
import {
  describePlanning,
  TASK_PRIORITIES,
  TASK_PRIORITY_LABELS,
  type TaskPlanning,
} from '@/features/tasks/entities/task-planning';
import type TaskRecord from '@/features/tasks/entities/task-record';
import useDraftText from '@/features/tasks/events/use-draft-text';

type PlanningCallbacks = {
  onSaveEstimate: (estimateText: string) => void;
  onSavePlanning: (planningChanges: Partial<TaskPlanning>) => void;
  onSavePlanBetween: (windowStart: string, windowEnd: string) => void;
};

type ItemPlanningProps = PlanningCallbacks & {
  task: TaskRecord | null;
  loadError: AppError | null;
  onLoad: () => void;
};

type PlanningFieldsProps = Omit<PlanningCallbacks, 'onSaveEstimate'> & { task: TaskRecord };

const NO_WINDOW = { start: '', end: '' } as const;

const PlanningFields = ({ task, onSavePlanning, onSavePlanBetween }: PlanningFieldsProps) => {
  const [windowDraft, setWindowDraft] = useState<{ start: string; end: string } | null>(null);
  const [refusedWindowCount, setRefusedWindowCount] = useState(0);
  const shownWindow = windowDraft ?? task.planBetween ?? NO_WINDOW;
  const shownEndCount = [shownWindow.start, shownWindow.end].filter(Boolean).length;

  const handleCommitWindow = (nextWindow: { start: string; end: string }) => {
    if (nextWindow.start !== '' && nextWindow.end !== '') {
      setWindowDraft(null);
      if (nextWindow.start === nextWindow.end) setRefusedWindowCount(refusedWindowCount + 1);
      onSavePlanBetween(nextWindow.start, nextWindow.end);
      return;
    }
    const isCleared = [nextWindow.start, nextWindow.end].filter(Boolean).length < shownEndCount;
    setWindowDraft(isCleared ? null : nextWindow);
    if (isCleared && task.planBetween !== null) onSavePlanning({ planBetween: null });
  };

  return (
    <>
      <div className="grid gap-1.5">
        <p className="text-[13px] font-medium text-foreground">Priority</p>
        <SegmentedControl
          label="Priority"
          options={TASK_PRIORITIES.map((priority) => TASK_PRIORITY_LABELS[priority])}
          selectedOption={TASK_PRIORITY_LABELS[task.priority]}
          onSelectOption={(chosenLabel) => {
            const chosenPriority = TASK_PRIORITIES.find(
              (priority) => TASK_PRIORITY_LABELS[priority] === chosenLabel,
            );
            if (chosenPriority !== undefined && chosenPriority !== task.priority) {
              onSavePlanning({ priority: chosenPriority });
            }
          }}
          className="w-full pointer-coarse:h-12 [&>button]:flex-1 pointer-coarse:[&>button]:h-11"
        />
      </div>
      <div className="grid gap-1.5">
        <p className="text-[13px] font-medium text-foreground">Plan between</p>
        <div key={refusedWindowCount} className="grid grid-cols-2 gap-3">
          <TimeField
            id="item-window-start"
            label="Plan between start"
            value={shownWindow.start}
            emptyText="Start"
            isClearable
            onCommit={(start) => handleCommitWindow({ start, end: shownWindow.end })}
          />
          <TimeField
            id="item-window-end"
            label="Plan between end"
            value={shownWindow.end}
            emptyText="End"
            isClearable
            suggestedTime={shownWindow.start === '' ? '' : hourAfter(shownWindow.start)}
            onCommit={(end) => handleCommitWindow({ start: shownWindow.start, end })}
          />
        </div>
      </div>
    </>
  );
};

const EstimateField = ({
  task,
  onSaveEstimate,
}: Pick<PlanningCallbacks, 'onSaveEstimate'> & { task: TaskRecord }) => {
  const estimateField = useDraftText<HTMLInputElement>(
    formatEstimate(task.estimateMinutes),
    onSaveEstimate,
  );
  return (
    <Field label="Estimate" htmlFor="item-estimate">
      <Input
        {...estimateField}
        id="item-estimate"
        placeholder="Like 45m, 2h or 1h 30m"
        autoComplete="off"
        className="tabular-nums pointer-coarse:h-11"
      />
    </Field>
  );
};

const ItemPlanning = ({
  task,
  loadError,
  onLoad,
  onSaveEstimate,
  onSavePlanning,
  onSavePlanBetween,
}: ItemPlanningProps) => (
  <ItemPart
    title="Planning"
    closedLine={task === null ? undefined : describePlanning(task)}
    onOpen={() => {
      if (task === null) onLoad();
    }}
  >
    {task !== null ? (
      <>
        <EstimateField task={task} onSaveEstimate={onSaveEstimate} />
        {task.parentId === null ? (
          <PlanningFields
            task={task}
            onSavePlanning={onSavePlanning}
            onSavePlanBetween={onSavePlanBetween}
          />
        ) : null}
      </>
    ) : loadError !== null ? (
      <LoadFailed loadError={loadError} onRetry={onLoad} />
    ) : (
      <LoadingStatus label="Loading planning" className="grid gap-5">
        <Skeleton className="h-16 w-full rounded-[10px]" />
        <Skeleton className="h-16 w-full rounded-[10px]" />
        <Skeleton className="h-16 w-full rounded-[10px]" />
      </LoadingStatus>
    )}
  </ItemPart>
);

export default ItemPlanning;
