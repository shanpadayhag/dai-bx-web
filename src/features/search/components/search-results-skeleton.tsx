import Skeleton from '@/core/components/atoms/skeleton';
import SkeletonText from '@/core/components/molecules/skeleton-text';

const RESULT_TITLE_CLASS_NAMES = ['w-52', 'w-40', 'w-60', 'w-44', 'w-48'] as const;

const SearchResultsSkeleton = () => (
  <ul aria-hidden="true" className="grid gap-0.5">
    <li className="px-3 pt-1 pb-1">
      <SkeletonText size="xs" className="w-12" />
    </li>
    {RESULT_TITLE_CLASS_NAMES.map((titleClassName) => (
      <li key={titleClassName} className="flex items-center gap-3 px-3 py-2.5">
        <Skeleton className="size-8 shrink-0 rounded-lg" />
        <span className="grid min-w-0 flex-1 gap-0.5">
          <SkeletonText className={titleClassName} />
          <SkeletonText size="xs" className="w-28" />
        </span>
      </li>
    ))}
  </ul>
);

export default SearchResultsSkeleton;
