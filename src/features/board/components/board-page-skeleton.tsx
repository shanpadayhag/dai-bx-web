import Skeleton from '@/core/components/atoms/skeleton';
import LoadingStatus from '@/core/components/molecules/loading-status';
import SkeletonText from '@/core/components/molecules/skeleton-text';
import BoardColumnsSkeleton from '@/features/board/components/board-columns-skeleton';

const BoardPageSkeleton = () => (
  <>
    <h1 className="sr-only">Board</h1>
    <LoadingStatus
      label="Loading your board"
      className="grid min-h-0 grid-cols-[minmax(0,1fr)] gap-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3 py-0.5">
          <SkeletonText size="title" className="w-36" />
          <Skeleton className="size-5" />
          <Skeleton className="h-4 w-20" />
        </div>
        <Skeleton className="h-9 w-28 rounded-[10px]" />
      </div>
      <BoardColumnsSkeleton />
    </LoadingStatus>
  </>
);

export default BoardPageSkeleton;
