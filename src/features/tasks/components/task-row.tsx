import { ChevronRight, GripVertical, MoreHorizontal, Play, Plus } from 'lucide-react';
import { useState, type DragEvent } from 'react';
import Badge from '@/core/components/atoms/badge';
import CompletionCircle from '@/core/components/atoms/completion-circle';
import IconButton from '@/core/components/atoms/icon-button';
import joinClassNames from '@/core/class-names';
import TaskRowDetails, { hasRowDetails } from '@/features/tasks/components/task-row-details';
import { formatEstimate } from '@/features/tasks/entities/estimate';
import type Task from '@/features/tasks/entities/task';
import type { DropPlacement } from '@/features/tasks/entities/task-drop';
import useTaskListKeys from '@/features/tasks/events/use-task-list-keys';

export const DRAGGED_TASK_DATA_TYPE = 'application/x-daibx-task';

export const taskRowId = (taskId: string) => `task-row-${taskId}`;
export const taskNameId = (taskId: string) => `task-name-${taskId}`;

export type TaskRowCallbacks = {
  onOpenTaskDetails: (taskId: string) => void;
  onOpenTaskActions: (taskId: string) => void;
  onDropTask: (
    draggedTaskId: string,
    targetTaskId: string,
    placement: DropPlacement,
    isTargetExpanded: boolean,
  ) => void;
  onToggleTaskDone: (taskId: string, isDone: boolean) => void;
  onToggleTaskExpanded: (taskId: string) => void;
  onStartAddingSubtask: (taskId: string) => void;
  onStartTask: (taskId: string) => void;
  runningListId: string;
  actionsMenuId: string;
  highlightedTaskId: string | null;
  detailsTaskId: string | null;
  todayDate: string;
  currentWallClock: string;
};

type TaskRowProps = TaskRowCallbacks & {
  task: Task;
};

const placementUnderPointer = (dragEvent: DragEvent<HTMLElement>): DropPlacement => {
  const rowBox = dragEvent.currentTarget.getBoundingClientRect();
  return dragEvent.clientY < rowBox.top + rowBox.height / 2 ? 'above' : 'below';
};

const TaskRow = ({
  task,
  onOpenTaskDetails,
  onToggleTaskDone,
  onToggleTaskExpanded,
  onStartAddingSubtask,
  onOpenTaskActions,
  onDropTask,
  onStartTask,
  runningListId,
  actionsMenuId,
  highlightedTaskId,
  detailsTaskId,
  todayDate,
  currentWallClock,
}: TaskRowProps) => {
  const [dropPlacement, setDropPlacement] = useState<DropPlacement | null>(null);
  const handleTaskNameKey = useTaskListKeys({ onToggleTaskExpanded, onStartTask });
  const hasSubtasks = task.tasks.length > 0;
  const doneSubtaskCount = task.tasks.filter((subtask) => subtask.isDone).length;
  const hasDetails = hasRowDetails(task);
  const isStartable = task.parentId === null && !task.isDone && !task.isTracking;
  const isDetailsOpen = task.id === detailsTaskId;

  return (
    <div
      id={taskRowId(task.id)}
      aria-current={task.id === highlightedTaskId ? 'true' : undefined}
      className={joinClassNames(
        'group/row relative flex min-h-11 items-start rounded-[10px] transition-[background-color,box-shadow] duration-500 focus-within:bg-surface hover:bg-surface sm:pr-1.5',
        isDetailsOpen && 'bg-surface',
        task.isTracking &&
          'bg-primary-soft/60 focus-within:bg-primary-soft/70 hover:bg-primary-soft/70',
        task.id === highlightedTaskId &&
          'bg-primary-soft ring-2 ring-primary/40 hover:bg-primary-soft',
      )}
      onDragOver={(dragEvent) => {
        dragEvent.preventDefault();
        dragEvent.dataTransfer.dropEffect = 'move';
        setDropPlacement(placementUnderPointer(dragEvent));
      }}
      onDragLeave={() => setDropPlacement(null)}
      onDrop={(dropEvent) => {
        dropEvent.preventDefault();
        setDropPlacement(null);
        const draggedTaskId = dropEvent.dataTransfer.getData(DRAGGED_TASK_DATA_TYPE);
        if (draggedTaskId === '') return;
        onDropTask(
          draggedTaskId,
          task.id,
          placementUnderPointer(dropEvent),
          hasSubtasks && task.isOpen,
        );
      }}
    >
      {dropPlacement === null ? null : (
        <span
          aria-hidden="true"
          data-drop-line={dropPlacement}
          className={joinClassNames(
            'pointer-events-none absolute inset-x-1 z-20 h-0.5 rounded-full bg-primary',
            dropPlacement === 'above' ? '-top-0.5' : '-bottom-0.5',
          )}
        />
      )}
      <span
        aria-hidden="true"
        title="Drag to reorder"
        draggable
        onDragStart={(dragEvent) => {
          dragEvent.dataTransfer.setData(DRAGGED_TASK_DATA_TYPE, task.id);
          dragEvent.dataTransfer.effectAllowed = 'move';
        }}
        className="hidden h-11 w-3.5 shrink-0 cursor-grab touch-none items-center justify-center text-muted-foreground/70 opacity-0 transition-opacity duration-150 group-focus-within/row:opacity-100 group-hover/row:opacity-100 active:cursor-grabbing sm:inline-flex pointer-coarse:hidden"
      >
        <GripVertical className="size-3.5" />
      </span>
      {hasSubtasks ? (
        <button
          type="button"
          aria-expanded={task.isOpen}
          aria-label={task.isOpen ? `Collapse ${task.name}` : `Expand ${task.name}`}
          onClick={() => onToggleTaskExpanded(task.id)}
          className="order-last inline-flex size-11 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-surface-strong hover:text-foreground focus-visible:ring-4 focus-visible:ring-primary/25 focus-visible:outline-none sm:order-none sm:w-6 sm:rounded-md sm:pointer-coarse:w-11"
        >
          <ChevronRight
            className={joinClassNames(
              'size-4 transition-transform duration-150 motion-reduce:transition-none sm:size-3.5',
              task.isOpen && 'rotate-90',
            )}
          />
        </button>
      ) : (
        <span className="hidden w-6 shrink-0 sm:block sm:pointer-coarse:w-11" />
      )}
      <span className="inline-flex h-11 shrink-0 items-center">
        <CompletionCircle
          isDone={task.isDone}
          label={`Mark ${task.name} as done`}
          onToggle={() => onToggleTaskDone(task.id, !task.isDone)}
        />
      </span>
      <div className="relative min-w-0 flex-1">
        <button
          type="button"
          id={taskNameId(task.id)}
          data-task-name={task.id}
          aria-haspopup="dialog"
          aria-expanded={isDetailsOpen}
          onClick={() => onOpenTaskDetails(task.id)}
          onKeyDown={(keyEvent) => handleTaskNameKey(keyEvent, task, isStartable)}
          className={joinClassNames(
            'block w-full px-1 text-left text-sm leading-5 before:absolute before:inset-0 before:rounded-lg focus-visible:outline-none focus-visible:before:ring-4 focus-visible:before:ring-primary/25',
            hasDetails ? 'pt-2.5 pb-0.5' : 'py-3',
          )}
        >
          <span
            className={joinClassNames(
              'line-clamp-2 break-words',
              task.isDone
                ? 'text-muted-foreground line-through decoration-border-strong'
                : 'text-foreground',
            )}
          >
            {task.name}
          </span>
        </button>
        {hasDetails ? (
          <div className="px-1">
            <TaskRowDetails task={task} todayDate={todayDate} currentWallClock={currentWallClock} />
          </div>
        ) : null}
      </div>
      <div className="flex min-h-11 shrink-0 items-center gap-1.5 sm:pl-2">
        {task.isTracking ? (
          <button
            type="button"
            popoverTarget={runningListId}
            aria-label={`${task.name} is running: show what’s running`}
            className="inline-flex min-h-8 items-center rounded-md focus-visible:ring-4 focus-visible:ring-primary/25 focus-visible:outline-none pointer-coarse:min-h-11 pointer-coarse:min-w-11"
          >
            <Badge tone="primary">
              <span className="size-1.5 rounded-full bg-primary" />
              Running
            </Badge>
          </button>
        ) : null}
        <div className="grid items-center justify-items-end sm:pointer-coarse:flex sm:pointer-coarse:gap-1.5 [&>*]:col-start-1 [&>*]:row-start-1">
          <span className="hidden items-center gap-2.5 text-xs text-muted-foreground tabular-nums transition-opacity duration-150 sm:flex sm:pointer-fine:group-focus-within/row:opacity-0 sm:pointer-fine:group-hover/row:opacity-0">
            {hasSubtasks ? (
              <span>
                {doneSubtaskCount}/{task.tasks.length}
                <span className="sr-only"> subtasks done</span>
              </span>
            ) : null}
            {task.estimateMinutes === null ? null : (
              <span>{formatEstimate(task.estimateMinutes)}</span>
            )}
          </span>
          <span className="flex items-center transition-opacity duration-150 sm:pointer-fine:pointer-events-none sm:pointer-fine:opacity-0 sm:pointer-fine:group-focus-within/row:pointer-events-auto sm:pointer-fine:group-focus-within/row:opacity-100 sm:pointer-fine:group-hover/row:pointer-events-auto sm:pointer-fine:group-hover/row:opacity-100">
            {isStartable ? (
              <IconButton
                label={`Start ${task.name}`}
                onClick={() => onStartTask(task.id)}
                className="size-11 text-primary hover:bg-primary-soft hover:text-primary-soft-foreground sm:pointer-fine:size-8"
              >
                <Play className="fill-current" />
              </IconButton>
            ) : null}
            <IconButton
              label={`Add a subtask to ${task.name}`}
              className="hidden sm:inline-flex pointer-coarse:size-11"
              onClick={() => onStartAddingSubtask(task.id)}
            >
              <Plus />
            </IconButton>
            <IconButton
              label={`More actions for ${task.name}`}
              popoverTarget={actionsMenuId}
              className="hidden sm:inline-flex pointer-coarse:size-11"
              onClick={() => onOpenTaskActions(task.id)}
            >
              <MoreHorizontal />
            </IconButton>
          </span>
        </div>
      </div>
    </div>
  );
};

export default TaskRow;
