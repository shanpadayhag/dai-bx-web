import Skeleton from '@/core/components/atoms/skeleton';
import SkeletonText from '@/core/components/molecules/skeleton-text';

type BoardCardTileSkeletonProps = {
  hasOptions: boolean;
};

const BoardCardTileSkeleton = ({ hasOptions }: BoardCardTileSkeletonProps) => (
  <li className="grid gap-2 rounded-xl border border-border bg-background p-3 shadow-soft">
    {hasOptions ? <Skeleton className="h-5 w-14" /> : null}
    <SkeletonText className={hasOptions ? 'w-44' : 'w-32'} />
    {hasOptions ? <SkeletonText size="xs" className="w-20" /> : null}
  </li>
);

export default BoardCardTileSkeleton;
