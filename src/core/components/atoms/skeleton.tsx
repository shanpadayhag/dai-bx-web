import joinClassNames from '@/core/class-names';

type SkeletonProps = {
  className?: string;
};

const Skeleton = ({ className }: SkeletonProps) => (
  <span
    aria-hidden="true"
    className={joinClassNames(
      'block rounded-md bg-surface-strong motion-safe:animate-pulse',
      className,
    )}
  />
);

export default Skeleton;
