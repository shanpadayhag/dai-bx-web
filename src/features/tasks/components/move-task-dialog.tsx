import { CornerDownRight, MoveRight } from 'lucide-react';
import type AppError from '@/core/app-error';
import joinClassNames from '@/core/class-names';
import Button from '@/core/components/atoms/button';
import Skeleton from '@/core/components/atoms/skeleton';
import LoadFailed from '@/core/components/molecules/load-failed';
import LoadingStatus from '@/core/components/molecules/loading-status';
import PopoverPanel from '@/core/components/molecules/popover-panel';
import SkeletonText from '@/core/components/molecules/skeleton-text';
import type { FormEvent } from 'react';
import type MoveTarget from '@/features/tasks/entities/move-target';
import type TaskGroup from '@/features/tasks/entities/task-group';

type MoveTaskDialogProps = {
  dialogId: string;
  taskName: string;
  subtaskCount: number;
  taskGroups: readonly TaskGroup[];
  chosenTaskGroupId: TaskGroup['id'] | null;
  moveTargets: readonly MoveTarget[] | null;
  targetsLoadError: AppError | null;
  onChooseTaskGroup: (taskGroupId: TaskGroup['id']) => void;
  onSubmit: (submitEvent: FormEvent<HTMLFormElement>) => void;
};

const TARGET_NAME_CLASS_NAMES = ['w-40', 'w-52', 'w-36', 'w-44'] as const;

const optionClassName =
  'flex cursor-pointer items-center gap-2 rounded-lg text-[13px] transition-colors duration-150 has-checked:bg-primary-soft/70 has-checked:font-medium has-checked:text-foreground has-focus-visible:ring-4 has-focus-visible:ring-primary/15 hover:bg-surface';

const subtaskCountText = (subtaskCount: number) =>
  subtaskCount === 0
    ? 'Choose where it goes.'
    : `Its ${subtaskCount === 1 ? 'subtask moves' : `${subtaskCount} subtasks move`} with it.`;

const MoveTaskDialog = ({
  dialogId,
  taskName,
  subtaskCount,
  taskGroups,
  chosenTaskGroupId,
  moveTargets,
  targetsLoadError,
  onChooseTaskGroup,
  onSubmit,
}: MoveTaskDialogProps) => {
  const chosenTaskGroup = taskGroups.find((taskGroup) => taskGroup.id === chosenTaskGroupId);

  return (
    <PopoverPanel id={dialogId} label={`Move ${taskName}`}>
      <form className="grid gap-5 p-5 sm:p-6" onSubmit={onSubmit}>
        <div className="flex items-start gap-3">
          <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary-soft-foreground">
            <MoveRight className="size-5" />
          </span>
          <div className="grid min-w-0 gap-1">
            <h2 className="text-base font-semibold text-balance text-foreground">
              Move “{taskName}”
            </h2>
            <p className="text-sm text-muted-foreground">{subtaskCountText(subtaskCount)}</p>
          </div>
        </div>
        <fieldset className="grid gap-2">
          <legend className="mb-1.5 text-[13px] font-medium text-foreground">Group</legend>
          <div className="flex flex-wrap gap-2">
            {taskGroups.map((taskGroup) => (
              <label
                key={taskGroup.id}
                className="inline-flex h-8 cursor-pointer items-center gap-2 rounded-lg border border-border px-2.5 text-[13px] font-medium text-foreground transition-colors duration-150 hover:border-border-strong has-checked:border-primary has-checked:bg-primary-soft/60 has-focus-visible:ring-4 has-focus-visible:ring-primary/15"
              >
                <input
                  type="radio"
                  name="move-group"
                  value={taskGroup.id}
                  checked={taskGroup.id === chosenTaskGroupId}
                  onChange={() => onChooseTaskGroup(taskGroup.id)}
                  className="sr-only"
                />
                {taskGroup.name}
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset className="grid gap-2">
          <legend className="mb-1.5 text-[13px] font-medium text-foreground">Put it</legend>
          <div
            key={chosenTaskGroupId ?? 'none'}
            className="grid max-h-64 grid-cols-[minmax(0,1fr)] gap-0.5 overflow-y-auto overscroll-contain rounded-xl border border-border p-1.5"
          >
            <label className={joinClassNames(optionClassName, 'h-9 px-2.5 text-foreground')}>
              <input type="radio" name="move-parent" value="" defaultChecked className="sr-only" />
              At the top of {chosenTaskGroup?.name ?? 'the group'}
            </label>
            {moveTargets !== null ? null : targetsLoadError === null ? (
              <LoadingStatus label="Loading its tasks" className="grid gap-0.5">
                {TARGET_NAME_CLASS_NAMES.map((nameClassName) => (
                  <span key={nameClassName} className="flex h-9 items-center gap-2 px-2.5">
                    <Skeleton className="size-3.5" />
                    <SkeletonText size="caption" className={nameClassName} />
                  </span>
                ))}
              </LoadingStatus>
            ) : (
              <LoadFailed
                loadError={targetsLoadError}
                className="p-2.5"
                onRetry={() => {
                  if (chosenTaskGroupId !== null) onChooseTaskGroup(chosenTaskGroupId);
                }}
              />
            )}
            {(moveTargets ?? []).map((moveTarget) => (
              <label
                key={moveTarget.id}
                style={{ paddingLeft: `${0.625 + moveTarget.depth * 1.25}rem` }}
                className={joinClassNames(
                  optionClassName,
                  'h-9 pr-2.5',
                  moveTarget.isDone ? 'text-muted-foreground' : 'text-foreground',
                )}
              >
                <input type="radio" name="move-parent" value={moveTarget.id} className="sr-only" />
                <CornerDownRight className="size-3.5 shrink-0 text-muted-foreground" />
                <span className="truncate">Under {moveTarget.name}</span>
                {moveTarget.isDone ? (
                  <span className="ml-auto shrink-0 text-xs text-muted-foreground">
                    done · reopens
                  </span>
                ) : null}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="flex justify-end gap-2">
          <Button variant="ghost" popoverTarget={dialogId} popoverTargetAction="hide">
            Cancel
          </Button>
          <Button type="submit" disabled={moveTargets === null}>
            Move task
          </Button>
        </div>
      </form>
    </PopoverPanel>
  );
};

export default MoveTaskDialog;
