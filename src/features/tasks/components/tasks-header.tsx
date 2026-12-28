import { EyeOff, MoreHorizontal } from 'lucide-react';
import type { ReactNode } from 'react';
import Badge from '@/core/components/atoms/badge';
import Button from '@/core/components/atoms/button';
import IconButton from '@/core/components/atoms/icon-button';
import Skeleton from '@/core/components/atoms/skeleton';
import SegmentedControl from '@/core/components/molecules/segmented-control';
import SkeletonText from '@/core/components/molecules/skeleton-text';
import type { TaskView } from '@/features/tasks/data_sources/local_storage/task-view-source';
import { formatEstimate } from '@/features/tasks/entities/estimate';
import type { GroupTasks } from '@/features/tasks/entities/group-tasks';
import { remainingMinutes } from '@/features/tasks/entities/remaining-time';
import type TaskGroup from '@/features/tasks/entities/task-group';

const TASK_VIEW_LABELS = { open: 'Open', all: 'All' } as const;

type TaskViewControlProps = {
  taskView: TaskView;
  onChooseTaskView?: (taskView: TaskView) => void;
};

type TasksHeaderProps = TaskViewControlProps & {
  title: ReactNode;
  taskGroup: TaskGroup | null;
  groupTasks: GroupTasks | null;
  isLoading: boolean;
  availabilityNote: string | null;
  actionsMenuId: string;
  onOpenGroupActions: (taskGroupId: TaskGroup['id']) => void;
  onShowGroup: (taskGroupId: TaskGroup['id']) => void;
};

const describeCounts = ({ openCount, doneCount, tasks }: GroupTasks) => {
  const minutesLeft = remainingMinutes(tasks);
  return [
    `${openCount} open`,
    `${doneCount} done`,
    ...(minutesLeft === null ? [] : [`about ${formatEstimate(minutesLeft)} left`]),
  ].join(' · ');
};

const TaskViewControl = ({ taskView, onChooseTaskView }: TaskViewControlProps) => (
  <SegmentedControl
    label="Which tasks to show"
    options={[TASK_VIEW_LABELS.open, TASK_VIEW_LABELS.all]}
    selectedOption={TASK_VIEW_LABELS[taskView]}
    onSelectOption={(chosenLabel) =>
      onChooseTaskView?.(chosenLabel === TASK_VIEW_LABELS.open ? 'open' : 'all')
    }
    className="shrink-0 pointer-coarse:h-12 pointer-coarse:[&>button]:h-11 pointer-coarse:[&>button]:min-w-11"
  />
);

export const TasksHeaderSkeleton = () => (
  <div className="grid grid-cols-[minmax(0,1fr)] sm:gap-1">
    <div className="flex min-h-9 items-center pointer-coarse:min-h-11">
      <SkeletonText size="title" className="w-44" />
    </div>
    <div className="flex min-h-9 items-center justify-between gap-3 pointer-coarse:min-h-12">
      <SkeletonText className="w-28" />
      <Skeleton className="h-9 w-[106px] rounded-[10px] pointer-coarse:h-12" />
    </div>
  </div>
);

const TasksHeader = ({
  title,
  taskGroup,
  groupTasks,
  isLoading,
  availabilityNote,
  actionsMenuId,
  taskView,
  onChooseTaskView,
  onOpenGroupActions,
  onShowGroup,
}: TasksHeaderProps) => (
  <header className="grid grid-cols-[minmax(0,1fr)] sm:gap-1">
    <div className="flex min-h-9 items-center gap-1 pointer-coarse:min-h-11">
      <h1 className="flex min-w-0 text-2xl font-semibold tracking-[-0.02em] text-foreground">
        {title}
      </h1>
      {taskGroup === null ? null : (
        <IconButton
          label="Group actions"
          popoverTarget={actionsMenuId}
          onClick={() => onOpenGroupActions(taskGroup.id)}
          className="ml-auto lg:ml-0 pointer-coarse:size-11"
        >
          <MoreHorizontal />
        </IconButton>
      )}
    </div>
    {taskGroup === null ? null : (
      <div className="flex min-h-9 items-center justify-between gap-3 pointer-coarse:min-h-12">
        {groupTasks !== null ? (
          <p className="text-sm text-muted-foreground tabular-nums">{describeCounts(groupTasks)}</p>
        ) : isLoading ? (
          <SkeletonText className="w-28" />
        ) : (
          <span />
        )}
        <TaskViewControl taskView={taskView} onChooseTaskView={onChooseTaskView} />
      </div>
    )}
    {taskGroup !== null && taskGroup.hidden ? (
      <div className="flex flex-wrap items-center gap-2">
        <Badge>
          <EyeOff aria-hidden="true" />
          Hidden
        </Badge>
        <Button
          variant="ghost"
          size="sm"
          className="text-primary pointer-coarse:h-11"
          onClick={() => onShowGroup(taskGroup.id)}
        >
          Show again
        </Button>
      </div>
    ) : null}
    {taskGroup !== null && !taskGroup.hidden && !taskGroup.timetable.dueNow ? (
      <div>
        <Badge tone="warning">
          Not due now
          {availabilityNote === null ? null : (
            <span className="font-normal opacity-80">· {availabilityNote}</span>
          )}
        </Badge>
      </div>
    ) : null}
  </header>
);

export default TasksHeader;
