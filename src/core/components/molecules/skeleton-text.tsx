import joinClassNames from '@/core/class-names';
import Skeleton from '@/core/components/atoms/skeleton';

type SkeletonTextSize = 'xs' | 'caption' | 'sm' | 'title';

type SkeletonTextProps = {
  size?: SkeletonTextSize;
  className?: string;
};

const lineClassNames: Record<SkeletonTextSize, string> = {
  xs: 'h-4',
  caption: 'h-[19.5px]',
  sm: 'h-5',
  title: 'h-8',
};

const blockClassNames: Record<SkeletonTextSize, string> = {
  xs: 'h-2.5',
  caption: 'h-3',
  sm: 'h-3.5',
  title: 'h-6',
};

const SkeletonText = ({ size = 'sm', className }: SkeletonTextProps) => (
  <span aria-hidden="true" className={joinClassNames('flex items-center', lineClassNames[size])}>
    <Skeleton className={joinClassNames('max-w-full', blockClassNames[size], className)} />
  </span>
);

export default SkeletonText;
