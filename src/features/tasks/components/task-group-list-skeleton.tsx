import SkeletonText from '@/core/components/molecules/skeleton-text';
import Skeleton from '@/core/components/atoms/skeleton';

const GROUP_NAME_CLASS_NAMES = ['w-24', 'w-28', 'w-20', 'w-24', 'w-32', 'w-20', 'w-28'] as const;

const TaskGroupListSkeleton = () => (
  <div aria-hidden="true" className="hidden min-w-0 content-start gap-0.5 lg:grid">
    <div className="flex h-8 items-center px-2.5 pointer-coarse:h-11">
      <SkeletonText size="xs" className="w-14" />
    </div>
    {GROUP_NAME_CLASS_NAMES.map((nameClassName, groupIndex) => (
      <span
        key={groupIndex}
        className="flex min-h-9 items-center justify-between gap-2 px-2.5 py-1.5 pointer-coarse:min-h-11"
      >
        <SkeletonText className={nameClassName} />
        <Skeleton className="h-2.5 w-3" />
      </span>
    ))}
  </div>
);

export default TaskGroupListSkeleton;
