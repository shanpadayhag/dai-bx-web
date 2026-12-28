import joinClassNames from '@/core/class-names';
import Skeleton from '@/core/components/atoms/skeleton';
import LoadingStatus from '@/core/components/molecules/loading-status';
import SkeletonText from '@/core/components/molecules/skeleton-text';
import TaskGroupListSkeleton from '@/features/tasks/components/task-group-list-skeleton';
import { TaskRowsSkeleton } from '@/features/tasks/components/task-row-skeleton';
import { TasksHeaderSkeleton } from '@/features/tasks/components/tasks-header';

export const tasksPageClassName = (isListBeside: boolean) =>
  joinClassNames(
    'mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)] gap-6',
    isListBeside && 'lg:grid-cols-[200px_minmax(0,1fr)] lg:gap-8',
  );

export const TASKS_COLUMN_CLASS_NAME =
  'grid min-w-0 grid-cols-[minmax(0,1fr)] content-start gap-1.5 sm:gap-3 lg:gap-5';

export const TASKS_CARD_CLASS_NAME =
  'grid grid-cols-[minmax(0,1fr)] gap-1 rounded-2xl border border-border bg-background p-1 sm:gap-1.5 shadow-soft sm:p-3';

type TasksPageSkeletonProps = {
  isGroupListCollapsed?: boolean;
};

const TasksPageSkeleton = ({ isGroupListCollapsed = false }: TasksPageSkeletonProps) => (
  <LoadingStatus label="Loading your tasks" className={tasksPageClassName(!isGroupListCollapsed)}>
    {isGroupListCollapsed ? null : <TaskGroupListSkeleton />}
    <div className={TASKS_COLUMN_CLASS_NAME}>
      <TasksHeaderSkeleton />
      <div className={TASKS_CARD_CLASS_NAME}>
        <div className="flex h-[43px] items-center gap-2 border-b border-border px-3 pb-1.5 pointer-coarse:h-[51px]">
          <Skeleton className="size-4" />
          <SkeletonText className="w-40" />
        </div>
        <TaskRowsSkeleton />
      </div>
    </div>
  </LoadingStatus>
);

export default TasksPageSkeleton;
