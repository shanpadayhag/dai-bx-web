import Skeleton from '@/core/components/atoms/skeleton';

const SHOWN_WEEKS = 6;
const WEEK_DAYS = 7;

const CalendarSkeleton = () => (
  <div role="status" className="grid">
    <span className="sr-only">Loading the calendar</span>
    <span className="flex h-11 items-center justify-between px-3">
      <Skeleton className="h-4 w-32" />
      <Skeleton className="h-4 w-14" />
    </span>
    <span className="h-7" />
    <span className="grid grid-cols-7">
      {Array.from({ length: SHOWN_WEEKS * WEEK_DAYS }, (_, dayIndex) => (
        <span key={dayIndex} className="grid h-11 place-items-center">
          <Skeleton className="size-7 rounded-full" />
        </span>
      ))}
    </span>
  </div>
);

export default CalendarSkeleton;
