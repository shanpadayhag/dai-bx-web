import Skeleton from '@/core/components/atoms/skeleton';
import SettingRowSkeleton from '@/features/settings/components/setting-row-skeleton';

const SWITCH_TITLE_CLASS_NAMES = ['w-24', 'w-28', 'w-32', 'w-48'] as const;

const NotificationSettingsSkeleton = () => (
  <>
    <SettingRowSkeleton
      titleClassName="w-24"
      control={<Skeleton className="h-8 w-20 rounded-lg" />}
    />
    {SWITCH_TITLE_CLASS_NAMES.map((titleClassName) => (
      <SettingRowSkeleton
        key={titleClassName}
        titleClassName={titleClassName}
        control={<Skeleton className="h-5.5 w-9.5 rounded-full" />}
      />
    ))}
  </>
);

export default NotificationSettingsSkeleton;
