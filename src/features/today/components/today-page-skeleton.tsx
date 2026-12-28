import LoadingStatus from '@/core/components/molecules/loading-status';
import SkeletonText from '@/core/components/molecules/skeleton-text';
import ActivityEntriesSkeleton from '@/features/activity/components/activity-entries-skeleton';
import RunningNowSkeleton from '@/features/today/components/running-now-skeleton';
import TodayAgendaSkeleton from '@/features/today/components/today-agenda-skeleton';
import UpNextSkeleton from '@/features/today/components/up-next-skeleton';

const sectionTitleClassName = 'text-[13px] font-semibold text-foreground';

const TodayPageSkeleton = () => (
  <LoadingStatus label="Loading your day" className="mx-auto grid max-w-6xl gap-6">
    <div className="grid gap-1">
      <SkeletonText className="w-40" />
      <SkeletonText size="title" className="w-64" />
    </div>
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
      <div className="grid content-start gap-6">
        <RunningNowSkeleton />
        <section className="grid gap-2 rounded-2xl border border-border bg-background p-3 shadow-soft">
          <h2 className={`px-2 pt-1.5 ${sectionTitleClassName}`}>Up next</h2>
          <UpNextSkeleton />
        </section>
      </div>
      <div className="grid content-start gap-6">
        <section className="grid gap-4 rounded-2xl border border-border bg-background p-5 shadow-soft">
          <h2 className={sectionTitleClassName}>On the calendar</h2>
          <TodayAgendaSkeleton />
        </section>
        <section className="grid gap-3 rounded-2xl border border-border bg-background p-5 shadow-soft">
          <h2 className={sectionTitleClassName}>Activity</h2>
          <ActivityEntriesSkeleton rowCount={4} />
        </section>
      </div>
    </div>
  </LoadingStatus>
);

export default TodayPageSkeleton;
