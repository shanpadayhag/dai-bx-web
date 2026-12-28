import SkeletonText from '@/core/components/molecules/skeleton-text';

type ActivityEntriesSkeletonProps = {
  rowCount: number;
};

const ENTRY_CLASS_NAMES = ['w-52', 'w-40', 'w-60', 'w-44'] as const;

const ActivityEntriesSkeleton = ({ rowCount }: ActivityEntriesSkeletonProps) => (
  <ul aria-hidden="true" className="grid gap-3">
    {Array.from({ length: rowCount }, (_, rowIndex) => (
      <li key={rowIndex} className="grid grid-cols-[60px_1fr] gap-3">
        <SkeletonText size="xs" className="w-9" />
        <span className="grid min-w-0 gap-0.5">
          <SkeletonText
            size="caption"
            className={ENTRY_CLASS_NAMES[rowIndex % ENTRY_CLASS_NAMES.length]}
          />
          <SkeletonText size="xs" className="w-24" />
        </span>
      </li>
    ))}
  </ul>
);

export default ActivityEntriesSkeleton;
