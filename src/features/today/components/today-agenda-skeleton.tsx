import Skeleton from '@/core/components/atoms/skeleton';
import SkeletonText from '@/core/components/molecules/skeleton-text';

const EVENT_CLASS_NAMES = ['w-40', 'w-28', 'w-44', 'w-32'] as const;

const TodayAgendaSkeleton = () => (
  <ul aria-hidden="true" className="grid">
    {EVENT_CLASS_NAMES.map((titleClassName) => (
      <li
        key={titleClassName}
        className="grid grid-cols-[60px_14px_1fr_auto] items-start gap-3 pb-3 last:pb-0"
      >
        <SkeletonText size="xs" className="w-9" />
        <span className="flex justify-center pt-1">
          <Skeleton className="size-2.5 rounded-full" />
        </span>
        <span className="grid min-w-0 gap-0.5">
          <SkeletonText className={titleClassName} />
          <SkeletonText size="xs" className="w-24" />
        </span>
      </li>
    ))}
  </ul>
);

export default TodayAgendaSkeleton;
