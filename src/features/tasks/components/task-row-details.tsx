import { ArrowDown, CalendarDays, Clock, Flag, KanbanSquare } from 'lucide-react';
import Link from 'next/link';
import joinClassNames from '@/core/class-names';
import { ARCHIVED_PLACE_NAME } from '@/features/tasks/entities/describe-group-card';
import type Task from '@/features/tasks/entities/task';
import { taskCardPath } from '@/features/tasks/entities/task-card';
import { formatDue, formatPlanBetween, isDuePast } from '@/features/tasks/entities/task-planning';

type TaskRowDetailsProps = {
  task: Task;
  todayDate: string;
  currentWallClock: string;
};

const detailClassName = 'inline-flex min-w-0 items-center gap-1 [&_svg]:size-3 [&_svg]:shrink-0';

export const hasRowDetails = ({ due, planBetween, priority, card }: Task) =>
  due !== null || planBetween !== null || priority !== 'normal' || card !== null;

const TaskRowDetails = ({ task, todayDate, currentWallClock }: TaskRowDetailsProps) => {
  const isOverdue = task.due !== null && !task.isDone && isDuePast(task.due, currentWallClock);

  return (
    <p
      data-row-details
      className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-0.5 pb-2.5 text-xs leading-4 text-muted-foreground tabular-nums"
    >
      {task.due === null ? null : (
        <span className={joinClassNames(detailClassName, isOverdue && 'font-medium text-warning')}>
          <CalendarDays aria-hidden="true" />
          <span className="sr-only">Due </span>
          {isOverdue ? 'Overdue · ' : null}
          {formatDue(task.due, todayDate)}
        </span>
      )}
      {task.planBetween === null ? null : (
        <span className={detailClassName}>
          <Clock aria-hidden="true" />
          <span className="sr-only">Plan between </span>
          {formatPlanBetween(task.planBetween)}
        </span>
      )}
      {task.priority === 'normal' ? null : (
        <span
          className={joinClassNames(
            detailClassName,
            task.priority === 'high' && 'font-medium text-danger',
          )}
        >
          {task.priority === 'high' ? (
            <Flag aria-hidden="true" />
          ) : (
            <ArrowDown aria-hidden="true" />
          )}
          {task.priority === 'high' ? 'High' : 'Low'}
          <span className="sr-only"> priority</span>
        </span>
      )}
      {task.card === null ? null : (
        <Link
          href={taskCardPath(task.card)}
          aria-label={`On the board: ${task.card.listName ?? ARCHIVED_PLACE_NAME}`}
          className={joinClassNames(
            detailClassName,
            'relative z-10 max-w-full rounded-sm underline-offset-4 hover:text-foreground hover:underline focus-visible:ring-4 focus-visible:ring-primary/25 focus-visible:outline-none pointer-coarse:pointer-events-none',
          )}
        >
          <KanbanSquare aria-hidden="true" />
          <span className="truncate">{task.card.listName ?? ARCHIVED_PLACE_NAME}</span>
        </Link>
      )}
    </p>
  );
};

export default TaskRowDetails;
