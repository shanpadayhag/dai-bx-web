import Skeleton from '@/core/components/atoms/skeleton';

type CalendarDayBlocksSkeletonProps = {
  dayIndex: number;
  hourHeight: number;
};

const DAY_BLOCKS: readonly (readonly { startHour: number; hours: number }[])[] = [
  [{ startHour: 9, hours: 1.5 }],
  [
    { startHour: 10, hours: 1 },
    { startHour: 14, hours: 2 },
  ],
  [{ startHour: 8.5, hours: 1 }],
  [{ startHour: 13, hours: 1.5 }],
  [
    { startHour: 9.5, hours: 2 },
    { startHour: 15, hours: 1 },
  ],
  [],
  [{ startHour: 11, hours: 1 }],
];

const CalendarDayBlocksSkeleton = ({ dayIndex, hourHeight }: CalendarDayBlocksSkeletonProps) =>
  (DAY_BLOCKS[dayIndex % DAY_BLOCKS.length] ?? []).map(({ startHour, hours }) => (
    <span
      key={startHour}
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-1"
      style={{ top: startHour * hourHeight, height: hours * hourHeight }}
    >
      <Skeleton className="h-full rounded-lg" />
    </span>
  ));

export default CalendarDayBlocksSkeleton;
