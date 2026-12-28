'use client';

import { useEffect } from 'react';
import Button from '@/core/components/atoms/button';
import LoadFailed from '@/core/components/molecules/load-failed';
import LoadingStatus from '@/core/components/molecules/loading-status';
import ActivityEntriesSkeleton from '@/features/activity/components/activity-entries-skeleton';
import ActivityEntryList from '@/features/activity/components/activity-entry-list';
import ActivityPageHeader from '@/features/activity/components/activity-page-header';
import ActivityPageSkeleton from '@/features/activity/components/activity-page-skeleton';
import { groupActivityByDay } from '@/features/activity/entities/activity-entry';
import useActivityEvents from '@/features/activity/events/use-activity-events';
import useActivityStates from '@/features/activity/states/use-activity-states';
import { useTracking } from '@/features/tracking/states/tracking-context';

const ActivityPage = () => {
  const { calendarTimeZone } = useTracking();
  const states = useActivityStates();
  const { handleLoadFirstPage, handleLoadMore } = useActivityEvents(states);
  const { activityEntries, nextCursor, isLoadingMore, loadError } = states;

  useEffect(() => {
    void handleLoadFirstPage();
  }, [handleLoadFirstPage]);

  if (activityEntries === null) {
    return loadError === null ? (
      <ActivityPageSkeleton />
    ) : (
      <div className="mx-auto grid max-w-3xl gap-6">
        <ActivityPageHeader />
        <section className="rounded-2xl border border-border bg-background p-5 shadow-soft">
          <LoadFailed loadError={loadError} onRetry={() => void handleLoadFirstPage()} />
        </section>
      </div>
    );
  }

  const activityDays = groupActivityByDay(activityEntries, calendarTimeZone, new Date());

  return (
    <div className="mx-auto grid max-w-3xl gap-6">
      <ActivityPageHeader />
      {activityEntries.length === 0 ? (
        <section className="grid gap-1 rounded-2xl border border-border bg-background p-5 shadow-soft">
          <h2 className="text-[13px] font-semibold text-foreground">No activity yet</h2>
          <p className="text-[13px] text-muted-foreground">
            Start a task, tick one off or move a card, and it shows up here.
          </p>
        </section>
      ) : (
        <>
          {activityDays.map((activityDay) => (
            <section
              key={activityDay.calendarDate}
              aria-label={activityDay.dayLabel}
              className="grid gap-3 rounded-2xl border border-border bg-background p-5 shadow-soft"
            >
              <h2 className="text-[13px] font-semibold text-foreground">{activityDay.dayLabel}</h2>
              <ActivityEntryList
                activityEntries={activityDay.entries}
                timeZone={calendarTimeZone}
              />
            </section>
          ))}
          {isLoadingMore ? (
            <LoadingStatus
              label="Loading more activity"
              className="rounded-2xl border border-border bg-background p-5 shadow-soft"
            >
              <ActivityEntriesSkeleton rowCount={4} />
            </LoadingStatus>
          ) : null}
          {nextCursor === null ? null : (
            <div className="flex justify-center">
              <Button
                variant="secondary"
                onClick={() => void handleLoadMore()}
                disabled={isLoadingMore}
                aria-busy={isLoadingMore}
              >
                Load more
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default ActivityPage;
