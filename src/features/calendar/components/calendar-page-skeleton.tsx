import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import Button from '@/core/components/atoms/button';
import IconButton from '@/core/components/atoms/icon-button';
import Skeleton from '@/core/components/atoms/skeleton';
import LoadingStatus from '@/core/components/molecules/loading-status';
import SkeletonText from '@/core/components/molecules/skeleton-text';
import CalendarGridSkeleton from '@/features/calendar/components/calendar-grid-skeleton';

const CalendarPageSkeleton = () => (
  <>
    <h1 className="sr-only">Calendar</h1>
    <LoadingStatus label="Loading your calendar" className="grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-2 w-full sm:w-auto">
            <SkeletonText size="title" className="w-48" />
          </span>
          <IconButton label="Previous week" disabled>
            <ChevronLeft />
          </IconButton>
          <IconButton label="Next week" disabled>
            <ChevronRight />
          </IconButton>
          <Button variant="secondary" size="sm" disabled>
            Today
          </Button>
        </div>
        <div className="flex items-center gap-2">
          <Skeleton className="h-9 w-18 rounded-[10px]" />
          <Skeleton className="h-9 w-28 rounded-[10px]" />
          <Button disabled>
            <Plus />
            New event
          </Button>
        </div>
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,1fr)_300px]">
        <CalendarGridSkeleton />
        <div aria-hidden="true" className="grid content-start gap-4">
          <Skeleton className="h-[54px] rounded-2xl" />
          <div className="grid gap-3 rounded-2xl border border-border bg-background p-4 shadow-soft">
            <SkeletonText size="caption" className="w-20" />
            <SkeletonText size="caption" className="w-40" />
            <SkeletonText size="caption" className="w-36" />
          </div>
        </div>
      </div>
    </LoadingStatus>
  </>
);

export default CalendarPageSkeleton;
