import Skeleton from '@/core/components/atoms/skeleton';
import LoadingStatus from '@/core/components/molecules/loading-status';
import SkeletonText from '@/core/components/molecules/skeleton-text';

const BLOCK_NAME_CLASS_NAMES = ['w-36', 'w-28', 'w-40'] as const;

type PlanPanelSkeletonProps = {
  dayCount: 1 | 7;
};

const PlanPanelSkeleton = ({ dayCount }: PlanPanelSkeletonProps) => (
  <section
    aria-label="Plan"
    className="grid gap-4 rounded-2xl border-2 border-dashed border-primary/50 bg-background p-4 shadow-soft"
  >
    <h2 className="text-sm font-semibold text-foreground">
      Plan · {dayCount === 7 ? 'Next 7 days' : 'Today'}
    </h2>
    <LoadingStatus label="Finding times for your plan" className="grid gap-4">
      <SkeletonText size="caption" className="w-48" />
      <ul aria-hidden="true" className="grid gap-1">
        {BLOCK_NAME_CLASS_NAMES.map((nameClassName) => (
          <li key={nameClassName} className="flex items-center gap-2 px-2 py-1.5">
            <span className="grid min-w-0 flex-1">
              <SkeletonText className={nameClassName} />
              <SkeletonText size="xs" className="w-32" />
            </span>
            <Skeleton className="size-5" />
            <Skeleton className="mx-2 size-5" />
          </li>
        ))}
      </ul>
    </LoadingStatus>
  </section>
);

export default PlanPanelSkeleton;
