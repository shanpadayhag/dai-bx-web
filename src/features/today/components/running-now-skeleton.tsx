import SkeletonText from '@/core/components/molecules/skeleton-text';

const RunningNowSkeleton = () => (
  <div
    aria-hidden="true"
    className="grid gap-1 rounded-2xl border border-dashed border-border-strong bg-background p-5"
  >
    <SkeletonText size="caption" className="w-28" />
    <span className="grid">
      <SkeletonText size="caption" className="w-64 max-w-full" />
      <SkeletonText size="caption" className="w-20 sm:hidden" />
    </span>
  </div>
);

export default RunningNowSkeleton;
