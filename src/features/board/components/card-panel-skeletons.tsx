import Skeleton from '@/core/components/atoms/skeleton';
import SkeletonText from '@/core/components/molecules/skeleton-text';

const NOTE_LINE_CLASS_NAMES = ['w-24', 'w-full', 'w-3/5'] as const;
const TASK_NAME_CLASS_NAMES = ['w-44', 'w-32', 'w-52'] as const;
const RUN_DAY_CLASS_NAMES = ['w-28', 'w-32', 'w-28'] as const;
const MOVE_CLASS_NAMES = ['w-36', 'w-44', 'w-32'] as const;
const ARCHIVED_TITLE_CLASS_NAMES = ['w-40', 'w-52', 'w-36', 'w-44'] as const;

const CardNotesSkeleton = () => (
  <div aria-hidden="true" className="grid gap-1">
    {NOTE_LINE_CLASS_NAMES.map((lineClassName) => (
      <SkeletonText key={lineClassName} className={lineClassName} />
    ))}
  </div>
);

const LinkedTasksSkeleton = () => (
  <ul aria-hidden="true" className="grid gap-0.5">
    {TASK_NAME_CLASS_NAMES.map((nameClassName) => (
      <li key={nameClassName} className="flex items-center gap-3 px-1.5 py-1.5">
        <Skeleton className="size-4 shrink-0 rounded-full" />
        <SkeletonText className={nameClassName} />
      </li>
    ))}
  </ul>
);

const CardSchedulesSkeleton = () => (
  <div aria-hidden="true" className="flex items-start gap-3 rounded-xl border border-border p-3">
    <Skeleton className="mt-0.5 size-8 shrink-0" />
    <div className="grid min-w-0 flex-1 gap-0.5">
      <SkeletonText className="w-32" />
      <SkeletonText size="xs" className="w-48" />
      <SkeletonText size="xs" className="w-36" />
    </div>
  </div>
);

const ScheduleRunsSkeleton = () => (
  <ul
    aria-hidden="true"
    className="grid gap-px overflow-hidden rounded-lg border border-border bg-border"
  >
    {RUN_DAY_CLASS_NAMES.map((dayClassName, runIndex) => (
      <li key={runIndex} className="flex items-center justify-between bg-surface px-3 py-2">
        <SkeletonText size="xs" className={dayClassName} />
        <SkeletonText size="xs" className="w-10" />
      </li>
    ))}
  </ul>
);

const CardHistorySkeleton = () => (
  <ol aria-hidden="true" className="grid">
    {MOVE_CLASS_NAMES.map((moveClassName) => (
      <li
        key={moveClassName}
        className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 pb-3 last:pb-0"
      >
        <Skeleton className="size-6 rounded-full" />
        <div className="grid min-w-0 gap-0.5 pt-0.5">
          <SkeletonText className={moveClassName} />
          <SkeletonText size="xs" className="w-40" />
        </div>
      </li>
    ))}
  </ol>
);

const ArchivedCardsSkeleton = () => (
  <ul aria-hidden="true" className="grid divide-y divide-border rounded-xl border border-border">
    {ARCHIVED_TITLE_CLASS_NAMES.map((titleClassName) => (
      <li key={titleClassName} className="flex items-center gap-3 px-3 py-2.5">
        <div className="grid min-w-0 flex-1 gap-0.5">
          <SkeletonText className={titleClassName} />
          <SkeletonText size="xs" className="w-36" />
        </div>
        <Skeleton className="h-8 w-22 rounded-lg" />
      </li>
    ))}
  </ul>
);

export {
  ArchivedCardsSkeleton,
  CardHistorySkeleton,
  CardNotesSkeleton,
  CardSchedulesSkeleton,
  LinkedTasksSkeleton,
  ScheduleRunsSkeleton,
};
