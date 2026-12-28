import LoadingStatus from '@/core/components/molecules/loading-status';
import SkeletonText from '@/core/components/molecules/skeleton-text';
import ActivityEntriesSkeleton from '@/features/activity/components/activity-entries-skeleton';
import ActivityPageHeader from '@/features/activity/components/activity-page-header';

const ActivityPageSkeleton = () => (
  <div className="mx-auto grid max-w-3xl gap-6">
    <ActivityPageHeader />
    <LoadingStatus
      label="Loading your activity"
      className="grid gap-3 rounded-2xl border border-border bg-background p-5 shadow-soft"
    >
      <SkeletonText size="caption" className="w-16" />
      <ActivityEntriesSkeleton rowCount={8} />
    </LoadingStatus>
  </div>
);

export default ActivityPageSkeleton;
