import { ArrowDown, ArrowUp, KanbanSquare, MoveRight, Play, Plus, Trash2, X } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import type AppError from '@/core/app-error';
import joinClassNames from '@/core/class-names';
import Badge from '@/core/components/atoms/badge';
import Button from '@/core/components/atoms/button';
import CompletionCircle from '@/core/components/atoms/completion-circle';
import IconButton from '@/core/components/atoms/icon-button';
import Input from '@/core/components/atoms/input';
import DateField from '@/core/components/molecules/date-field';
import Field from '@/core/components/molecules/field';
import SegmentedControl from '@/core/components/molecules/segmented-control';
import TimeField from '@/core/components/molecules/time-field';
import { hourAfter } from '@/core/clock-time';
import useKeyboardInset from '@/core/use-keyboard-inset';
import { COMPUTER_WIDTH_QUERY } from '@/core/use-media-query';
import { taskNameId } from '@/features/tasks/components/task-row';
import { formatEstimate } from '@/features/tasks/entities/estimate';
import {
  TASK_PRIORITIES,
  TASK_PRIORITY_LABELS,
  type TaskPlanning,
} from '@/features/tasks/entities/task-planning';
import type TaskRecord from '@/features/tasks/entities/task-record';
import useDraftText from '@/features/tasks/events/use-draft-text';
import { TASK_LIST_SELECTOR, TASK_NAME_SELECTOR } from '@/features/tasks/events/use-task-list-keys';

export type TaskDetailsCallbacks = {
  onClose: () => void;
  onSaveName: (taskId: string, enteredName: string) => void;
  onSaveEstimate: (taskId: string, estimateText: string) => void;
  onSavePlanning: (taskId: string, planningChanges: Partial<TaskPlanning>) => void;
  onSavePlanBetween: (taskId: string, windowStart: string, windowEnd: string) => void;
  onToggleDone: (taskId: string, isDone: boolean) => void;
  onStart: (taskId: string) => void;
  onAddSubtask: (taskId: string) => void;
  onMoveBy: (taskId: string, positionStep: number) => void;
  onMoveTo: (taskId: string) => void;
  onDelete: (taskId: string) => void;
};

type TaskDetailsPanelProps = TaskDetailsCallbacks & {
  task: TaskRecord;
  isRunning: boolean;
  isFirstInList: boolean;
  isLastInList: boolean;
  subtaskCount: number;
  doneSubtaskCount: number;
  saveError: AppError | null;
};

type TaskPlanningFieldsProps = Pick<
  TaskDetailsPanelProps,
  'task' | 'onSavePlanning' | 'onSavePlanBetween'
>;

const NO_WINDOW = { start: '', end: '' } as const;
const wideButtonClassName = 'pointer-coarse:h-11';

const isInside = (pressTarget: Element, selector: string) => pressTarget.closest(selector) !== null;

const keepsPanelOpen = (pressTarget: Element) =>
  isInside(pressTarget, '[popover], [data-sonner-toaster]') ||
  isInside(pressTarget, TASK_NAME_SELECTOR) ||
  (isInside(pressTarget, TASK_LIST_SELECTOR) && window.matchMedia(COMPUTER_WIDTH_QUERY).matches);

const isAutoPopoverOpen = () =>
  [...document.querySelectorAll('[popover="auto"]')].some((popoverElement) =>
    popoverElement.matches(':popover-open'),
  );

const TaskPlanningFields = ({
  task,
  onSavePlanning,
  onSavePlanBetween,
}: TaskPlanningFieldsProps) => {
  const [windowDraft, setWindowDraft] = useState<{ start: string; end: string } | null>(null);
  const [refusedWindowCount, setRefusedWindowCount] = useState(0);
  const shownWindow = windowDraft ?? task.planBetween ?? NO_WINDOW;
  const shownEndCount = [shownWindow.start, shownWindow.end].filter(Boolean).length;

  const handleCommitWindow = (nextWindow: { start: string; end: string }) => {
    if (nextWindow.start !== '' && nextWindow.end !== '') {
      setWindowDraft(null);
      if (nextWindow.start === nextWindow.end) setRefusedWindowCount(refusedWindowCount + 1);
      onSavePlanBetween(task.id, nextWindow.start, nextWindow.end);
      return;
    }
    const isCleared = [nextWindow.start, nextWindow.end].filter(Boolean).length < shownEndCount;
    setWindowDraft(isCleared ? null : nextWindow);
    if (isCleared && task.planBetween !== null) onSavePlanning(task.id, { planBetween: null });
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
              onSavePlanning(task.id, { priority: chosenPriority });
            }
          }}
          className="w-full pointer-coarse:h-12 [&>button]:flex-1 pointer-coarse:[&>button]:h-11"
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Due date" htmlFor="details-due-date">
          <DateField
            id="details-due-date"
            label="Due date"
            value={task.due?.date ?? ''}
            isClearable
            onCommit={(dueDate) =>
              onSavePlanning(task.id, {
                due: dueDate === '' ? null : { date: dueDate, time: task.due?.time ?? null },
              })
            }
          />
        </Field>
        <Field label="Due time" htmlFor="details-due-time">
          <TimeField
            id="details-due-time"
            label="Due time"
            value={task.due?.time ?? ''}
            isClearable
            isDisabled={task.due === null}
            onCommit={(dueTime) => {
              if (task.due === null) return;
              onSavePlanning(task.id, {
                due: { date: task.due.date, time: dueTime === '' ? null : dueTime },
              });
            }}
          />
        </Field>
      </div>
      <div className="grid gap-1.5">
        <p className="text-[13px] font-medium text-foreground">Plan between</p>
        <div key={refusedWindowCount} className="grid grid-cols-2 gap-3">
          <TimeField
            id="details-window-start"
            label="Plan between start"
            value={shownWindow.start}
            emptyText="Start"
            isClearable
            onCommit={(start) => handleCommitWindow({ start, end: shownWindow.end })}
          />
          <TimeField
            id="details-window-end"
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

const DetailsLine = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="flex min-h-9 items-center justify-between gap-3 text-sm">
    <span className="shrink-0 text-[13px] font-medium text-foreground">{label}</span>
    {children}
  </div>
);

const TaskDetailsForm = ({
  task,
  isRunning,
  isFirstInList,
  isLastInList,
  subtaskCount,
  doneSubtaskCount,
  saveError,
  onClose,
  onSaveName,
  onSaveEstimate,
  onSavePlanning,
  onSavePlanBetween,
  onToggleDone,
  onStart,
  onAddSubtask,
  onMoveBy,
  onMoveTo,
  onDelete,
}: TaskDetailsPanelProps) => {
  const nameField = useDraftText<HTMLTextAreaElement>(task.name, (enteredName) =>
    onSaveName(task.id, enteredName),
  );
  const estimateField = useDraftText<HTMLInputElement>(
    formatEstimate(task.estimateMinutes),
    (estimateText) => onSaveEstimate(task.id, estimateText),
  );
  const isTopLevel = task.parentId === null;

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-5 p-4 sm:p-5">
      <div className="flex items-start gap-1">
        <CompletionCircle
          isDone={task.isDone}
          label={`Mark ${task.name} as done`}
          className="mt-0.5 -ml-1.5 pointer-coarse:-mt-0.5 pointer-coarse:-ml-3"
          onToggle={() => onToggleDone(task.id, !task.isDone)}
        />
        <textarea
          {...nameField}
          rows={1}
          maxLength={500}
          aria-label="Task name"
          className="field-sizing-content min-h-9 min-w-0 flex-1 resize-none rounded-lg border border-transparent bg-transparent px-2 py-1.5 text-base leading-6 font-semibold text-foreground hover:border-border focus-visible:border-primary focus-visible:ring-4 focus-visible:ring-primary/15 focus-visible:outline-none pointer-coarse:min-h-11 pointer-coarse:py-2.5"
        />
        <IconButton
          label="Close details"
          className="mt-0.5 pointer-coarse:mt-0 pointer-coarse:size-11"
          onClick={onClose}
        >
          <X />
        </IconButton>
      </div>
      {saveError === null ? null : (
        <div
          role="alert"
          className="grid gap-0.5 rounded-xl bg-danger-soft px-3 py-2.5 text-[13px]"
        >
          <p className="font-medium text-danger">{saveError.title}</p>
          <p className="text-foreground">{saveError.description}</p>
        </div>
      )}
      {isTopLevel && (isRunning || !task.isDone) ? (
        isRunning ? (
          <span>
            <Badge tone="primary">
              <span className="size-1.5 rounded-full bg-primary" />
              Running
            </Badge>
          </span>
        ) : (
          <Button className={wideButtonClassName} onClick={() => onStart(task.id)}>
            <Play className="fill-current" />
            Start
          </Button>
        )
      ) : null}
      <Field label="Estimate" htmlFor="details-estimate">
        <Input
          {...estimateField}
          id="details-estimate"
          placeholder="Like 45m, 2h or 1h 30m"
          autoComplete="off"
          className="tabular-nums pointer-coarse:h-11"
        />
      </Field>
      {isTopLevel ? (
        <TaskPlanningFields
          task={task}
          onSavePlanning={onSavePlanning}
          onSavePlanBetween={onSavePlanBetween}
        />
      ) : null}
      <div className="grid gap-1 border-t border-border pt-3">
        {task.card === null ? null : (
          <DetailsLine label="Card">
            <Link
              href={`/board?board=${task.card.boardId}&card=${task.card.id}`}
              aria-label={`Card: ${task.card.title}`}
              className="inline-flex min-h-9 min-w-0 items-center gap-1.5 rounded-lg px-2 text-primary underline-offset-4 hover:underline focus-visible:ring-4 focus-visible:ring-primary/25 focus-visible:outline-none pointer-coarse:min-h-11 [&_svg]:size-4 [&_svg]:shrink-0"
            >
              <KanbanSquare aria-hidden="true" />
              <span className="truncate">{task.card.title}</span>
            </Link>
          </DetailsLine>
        )}
        <DetailsLine label="Subtasks">
          <span className="flex items-center gap-2">
            <span className="text-[13px] text-muted-foreground tabular-nums">
              {subtaskCount === 0 ? 'None' : `${doneSubtaskCount} of ${subtaskCount} done`}
            </span>
            <Button
              variant="secondary"
              size="sm"
              className={wideButtonClassName}
              onClick={() => onAddSubtask(task.id)}
            >
              <Plus />
              Add a subtask
            </Button>
          </span>
        </DetailsLine>
      </div>
      <div className="flex flex-wrap gap-2 border-t border-border pt-4">
        <Button
          variant="secondary"
          size="sm"
          className={wideButtonClassName}
          disabled={isFirstInList}
          onClick={() => onMoveBy(task.id, -1)}
        >
          <ArrowUp />
          Move up
        </Button>
        <Button
          variant="secondary"
          size="sm"
          className={wideButtonClassName}
          disabled={isLastInList}
          onClick={() => onMoveBy(task.id, 1)}
        >
          <ArrowDown />
          Move down
        </Button>
        <Button
          variant="secondary"
          size="sm"
          className={wideButtonClassName}
          onClick={() => onMoveTo(task.id)}
        >
          <MoveRight />
          Move to…
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className={joinClassNames(
            wideButtonClassName,
            'ml-auto text-danger hover:bg-danger-soft hover:text-danger',
          )}
          onClick={() => onDelete(task.id)}
        >
          <Trash2 />
          Delete
        </Button>
      </div>
    </div>
  );
};

const TaskDetailsPanel = (detailsProps: TaskDetailsPanelProps) => {
  const { task, onClose } = detailsProps;
  const panelRef = useRef<HTMLDivElement>(null);
  const taskId = task.id;

  useKeyboardInset(panelRef);

  useLayoutEffect(() => {
    const panelElement = panelRef.current;
    panelElement?.showPopover();
    return () => {
      const focusedElement = document.activeElement;
      const isFocusElsewhere =
        focusedElement !== null &&
        focusedElement !== document.body &&
        !panelElement?.contains(focusedElement);
      const lastTaskId = panelElement?.dataset.taskId;
      panelElement?.hidePopover();
      if (isFocusElsewhere || lastTaskId === undefined) return;
      document.getElementById(taskNameId(lastTaskId))?.focus({ preventScroll: true });
    };
  }, []);

  useEffect(() => {
    panelRef.current?.focus({ preventScroll: true });
  }, [taskId]);

  useEffect(() => {
    const closeOnOutsidePress = (pressEvent: PointerEvent) => {
      if (pressEvent.target instanceof Element && !keepsPanelOpen(pressEvent.target)) onClose();
    };
    const closeOnEscape = (keyEvent: KeyboardEvent) => {
      if (keyEvent.key !== 'Escape' || keyEvent.defaultPrevented) return;
      if (!isAutoPopoverOpen()) onClose();
    };
    document.addEventListener('pointerdown', closeOnOutsidePress);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsidePress);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [onClose]);

  return (
    <div
      ref={panelRef}
      popover="manual"
      role="dialog"
      tabIndex={-1}
      data-task-id={taskId}
      aria-label={`Details of ${task.name}`}
      className="details-panel overflow-y-auto overscroll-contain border border-border bg-background p-0 text-foreground shadow-lift focus:outline-none"
    >
      <TaskDetailsForm key={taskId} {...detailsProps} />
    </div>
  );
};

export default TaskDetailsPanel;
