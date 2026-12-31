import Skeleton from '@/core/components/atoms/skeleton';
import LoadingStatus from '@/core/components/molecules/loading-status';
import PageHeader from '@/core/components/molecules/page-header';
import SkeletonText from '@/core/components/molecules/skeleton-text';
import NotificationSettingsSkeleton from '@/features/notifications/components/notification-settings-skeleton';
import SettingRowSkeleton from '@/features/settings/components/setting-row-skeleton';
import SettingsSection from '@/features/settings/components/settings-section';
import settingsSectionTexts from '@/features/settings/components/settings-section-texts';
import YourDataLinks from '@/features/settings/components/your-data-links';

const switchSkeleton = <Skeleton className="h-5.5 w-9.5 rounded-full" />;

const FieldSkeleton = () => (
  <div aria-hidden="true" className="grid content-start gap-1.5">
    <SkeletonText size="caption" className="w-24" />
    <Skeleton className="h-10 rounded-[10px]" />
  </div>
);

const SettingsPageSkeleton = () => (
  <div className="mx-auto grid max-w-4xl gap-8">
    <PageHeader
      title="Settings"
      description="Your account, how DaiBX looks, and how it tracks time."
    />
    <LoadingStatus
      label="Loading your settings"
      className="rounded-2xl border border-border bg-background px-5 py-8 shadow-soft sm:px-8"
    >
      <SettingsSection {...settingsSectionTexts.account}>
        <SettingRowSkeleton
          titleClassName="w-32"
          control={<Skeleton className="h-8 w-36 rounded-lg" />}
        />
      </SettingsSection>
      <SettingsSection {...settingsSectionTexts.appearance}>
        <div aria-hidden="true" className="flex flex-wrap gap-3">
          {Array.from({ length: 5 }, (_, accentIndex) => (
            <span key={accentIndex} className="grid justify-items-center gap-1.5">
              <Skeleton className="size-9 rounded-full" />
              <SkeletonText size="xs" className="w-10" />
            </span>
          ))}
        </div>
        <SettingRowSkeleton
          titleClassName="w-16"
          control={<Skeleton className="h-9 w-44 rounded-[10px]" />}
        />
      </SettingsSection>
      <SettingsSection {...settingsSectionTexts.categories}>
        <div aria-hidden="true" className="grid overflow-hidden rounded-xl border border-border">
          {Array.from({ length: 4 }, (_, categoryIndex) => (
            <span
              key={categoryIndex}
              className="flex h-[57px] items-center gap-3 border-b border-border px-3 last:border-b-0"
            >
              <Skeleton className="size-7 rounded-full" />
              <SkeletonText className="w-24" />
            </span>
          ))}
        </div>
      </SettingsSection>
      <SettingsSection {...settingsSectionTexts.timeTracking}>
        <SettingRowSkeleton titleClassName="w-44" control={switchSkeleton} />
        <div className="grid gap-4 sm:grid-cols-2">
          <FieldSkeleton />
          <FieldSkeleton />
        </div>
      </SettingsSection>
      <SettingsSection {...settingsSectionTexts.workingHours}>
        <div className="grid gap-4 sm:grid-cols-2">
          <FieldSkeleton />
          <FieldSkeleton />
        </div>
      </SettingsSection>
      <SettingsSection {...settingsSectionTexts.timeZone}>
        <SettingRowSkeleton titleClassName="w-40" control={switchSkeleton} />
      </SettingsSection>
      <SettingsSection {...settingsSectionTexts.notifications}>
        <NotificationSettingsSkeleton />
      </SettingsSection>
      <SettingsSection {...settingsSectionTexts.yourData}>
        <YourDataLinks />
      </SettingsSection>
    </LoadingStatus>
  </div>
);

export default SettingsPageSkeleton;
