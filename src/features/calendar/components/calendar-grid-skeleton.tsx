import Skeleton from '@/core/components/atoms/skeleton';
import CalendarScrollArea from '@/features/calendar/components/calendar-scroll-area';
import CalendarDayBlocksSkeleton from '@/features/calendar/components/calendar-day-blocks-skeleton';
import { formatHourLabel } from '@/features/calendar/entities/event-time';

const HOUR_HEIGHT = 56;
const FIRST_SHOWN_MINUTE = 7.5 * 60;
const WEEK_DAY_INDEXES = [0, 1, 2, 3, 4, 5, 6] as const;

const CalendarGridSkeleton = () => (
  <CalendarScrollArea initialScrollTop={(FIRST_SHOWN_MINUTE * HOUR_HEIGHT) / 60}>
    <div aria-hidden="true" className="min-w-[760px]">
      <div className="sticky top-0 z-10 grid grid-cols-[56px_repeat(7,minmax(0,1fr))] border-b border-border bg-background/95">
        <span />
        {WEEK_DAY_INDEXES.map((dayIndex) => (
          <span key={dayIndex} className="flex h-[52px] items-center justify-center gap-1.5">
            <Skeleton className="h-3 w-6" />
            <Skeleton className="size-6 rounded-full" />
          </span>
        ))}
      </div>
      <div className="grid grid-cols-[56px_repeat(7,minmax(0,1fr))] pt-3 pb-3">
        <div>
          {Array.from({ length: 24 }, (_, hourIndex) => (
            <div key={hourIndex} className="relative" style={{ height: HOUR_HEIGHT }}>
              {hourIndex === 0 ? null : (
                <span className="absolute -top-2 right-2 font-mono text-[11px] text-muted-foreground tabular-nums">
                  {formatHourLabel(hourIndex * 60)}
                </span>
              )}
            </div>
          ))}
        </div>
        {WEEK_DAY_INDEXES.map((dayIndex) => (
          <div
            key={dayIndex}
            className="relative border-l border-border"
            style={{
              height: 24 * HOUR_HEIGHT,
              backgroundImage: 'linear-gradient(to bottom, var(--border) 1px, transparent 1px)',
              backgroundSize: `100% ${HOUR_HEIGHT}px`,
            }}
          >
            <CalendarDayBlocksSkeleton dayIndex={dayIndex} hourHeight={HOUR_HEIGHT} />
          </div>
        ))}
      </div>
    </div>
  </CalendarScrollArea>
);

export default CalendarGridSkeleton;
