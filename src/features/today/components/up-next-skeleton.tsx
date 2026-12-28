import Skeleton from '@/core/components/atoms/skeleton';
import SkeletonText from '@/core/components/molecules/skeleton-text';

const TASK_NAME_CLASS_NAMES = ['w-56', 'w-40', 'w-48', 'w-36', 'w-52'] as const;

const UpNextSkeleton = () => (
  <ul aria-hidden="true" className="grid gap-0.5">
    {TASK_NAME_CLASS_NAMES.map((nameClassName) => (
      <li key={nameClassName} className="flex min-h-11 items-center gap-3 px-2 py-1.5">
        <Skeleton className="size-[18px] shrink-0 rounded-full" />
        <span className="grid min-w-0 flex-1 gap-1">
          <SkeletonText className={nameClassName} />
          <span className="flex h-5.5 items-center">
            <Skeleton className="h-2.5 w-24" />
          </span>
        </span>
        <Skeleton className="mx-2 size-4" />
      </li>
    ))}
  </ul>
);

export default UpNextSkeleton;
