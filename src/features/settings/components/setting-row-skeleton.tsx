import SkeletonText from '@/core/components/molecules/skeleton-text';
import type { ReactNode } from 'react';

type SettingRowSkeletonProps = {
  titleClassName: string;
  control: ReactNode;
};

const SettingRowSkeleton = ({ titleClassName, control }: SettingRowSkeletonProps) => (
  <div aria-hidden="true" className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
    <div className="grid min-w-0 flex-1 basis-44 gap-0.5">
      <SkeletonText className={titleClassName} />
      <SkeletonText size="caption" className="w-64 max-w-full" />
    </div>
    <div className="max-w-full shrink-0 pt-0.5">{control}</div>
  </div>
);

export default SettingRowSkeleton;
