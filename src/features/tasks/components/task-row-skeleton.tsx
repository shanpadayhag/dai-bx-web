import Skeleton from '@/core/components/atoms/skeleton';
import SkeletonText from '@/core/components/molecules/skeleton-text';

type TaskRowSkeletonProps = {
  nameClassName: string;
  hasDetails?: boolean;
};

const TaskRowSkeleton = ({ nameClassName, hasDetails = false }: TaskRowSkeletonProps) => (
  <li className="flex min-h-11 items-start sm:pr-1.5">
    <span className="hidden w-3.5 shrink-0 sm:block pointer-coarse:hidden" />
    <span className="hidden w-6 shrink-0 sm:block sm:pointer-coarse:w-11" />
    <span className="inline-flex h-11 w-8 shrink-0 items-center justify-center pointer-coarse:w-11">
      <Skeleton className="size-[18px] rounded-full" />
    </span>
    <span className={hasDetails ? 'min-w-0 flex-1 px-1 pt-2.5 pb-2.5' : 'min-w-0 flex-1 px-1 py-3'}>
      <SkeletonText className={nameClassName} />
      {hasDetails ? <SkeletonText size="xs" className="mt-0.5 w-32" /> : null}
    </span>
    <span className="hidden h-11 items-center sm:flex">
      <Skeleton className="h-2.5 w-8" />
    </span>
  </li>
);

const TASK_NAME_CLASS_NAMES = ['w-64', 'w-40', 'w-52', 'w-32', 'w-56', 'w-36'] as const;

export const TaskRowsSkeleton = () => (
  <ul aria-hidden="true" className="grid grid-cols-[minmax(0,1fr)] gap-0.5">
    {TASK_NAME_CLASS_NAMES.map((nameClassName, rowIndex) => (
      <TaskRowSkeleton
        key={nameClassName}
        nameClassName={nameClassName}
        hasDetails={rowIndex === 0 || rowIndex === 2}
      />
    ))}
  </ul>
);

export default TaskRowSkeleton;
