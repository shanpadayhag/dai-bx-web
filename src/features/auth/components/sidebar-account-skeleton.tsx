import Skeleton from '@/core/components/atoms/skeleton';
import SkeletonText from '@/core/components/molecules/skeleton-text';

const SidebarAccountSkeleton = () => (
  <div
    aria-hidden="true"
    className="mt-2 flex items-center gap-2.5 rounded-xl border border-border bg-background p-2"
  >
    <Skeleton className="size-8 rounded-full" />
    <div className="grid min-w-0 flex-1">
      <SkeletonText size="caption" className="w-24" />
      <SkeletonText size="xs" className="w-32" />
    </div>
    <span className="size-8" />
  </div>
);

export default SidebarAccountSkeleton;
