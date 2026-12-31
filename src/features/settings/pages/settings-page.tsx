'use client';

import TimeField from '@/core/components/molecules/time-field';
import { RotateCw, WifiOff } from 'lucide-react';
import { useEffect } from 'react';
import type { ThemeMode } from '@/core/appearance';
import Button from '@/core/components/atoms/button';
import Switch from '@/core/components/atoms/switch';
import EmptyState from '@/core/components/molecules/empty-state';
import CategoryPicker from '@/core/components/molecules/category-picker';
import Field from '@/core/components/molecules/field';
import PageHeader from '@/core/components/molecules/page-header';
import SegmentedControl from '@/core/components/molecules/segmented-control';
import AccentPicker from '@/features/settings/components/accent-picker';
import CalendarTimeZoneSetting from '@/features/settings/components/calendar-time-zone-setting';
import CategoryList from '@/features/settings/components/category-list';
import DeleteCategoryDialog from '@/features/settings/components/delete-category-dialog';
import MinutesInput from '@/features/settings/components/minutes-input';
import PlanningHoursSetting from '@/features/settings/components/planning-hours-setting';
import NotificationsSection from '@/features/notifications/components/notifications-section';
import SettingRow from '@/features/settings/components/setting-row';
import SettingsPageSkeleton from '@/features/settings/components/settings-page-skeleton';
import SettingsSection from '@/features/settings/components/settings-section';
import settingsSectionTexts from '@/features/settings/components/settings-section-texts';
import YourDataLinks from '@/features/settings/components/your-data-links';
import useSettingsEvents from '@/features/settings/events/use-settings-events';
import useSettingsStates from '@/features/settings/states/use-settings-states';

const themeOptions: readonly { label: string; theme: ThemeMode }[] = [
  { label: 'System', theme: 'system' },
  { label: 'Light', theme: 'light' },
  { label: 'Dark', theme: 'dark' },
];

const WORKING_HOURS_SECTION_ID = 'working-hours';

const SettingsPage = () => {
  const states = useSettingsStates();
  const events = useSettingsEvents(states);
  const { handleLoadAccount } = events;

  useEffect(() => {
    void handleLoadAccount();
  }, [handleLoadAccount]);

  const isSettingsLoaded = states.account !== null && states.timeTrackingSettings !== null;

  useEffect(() => {
    if (!isSettingsLoaded) return;
    const linkedSectionId = decodeURIComponent(window.location.hash.slice(1));
    if (linkedSectionId === '') return;
    document.getElementById(linkedSectionId)?.scrollIntoView();
  }, [isSettingsLoaded]);

  const header = (
    <PageHeader
      title="Settings"
      description="Your account, how DaiBX looks, and how it tracks time."
    />
  );

  if (states.account === null || states.timeTrackingSettings === null) {
    if (states.accountLoadError === null) return <SettingsPageSkeleton />;
    return (
      <div className="mx-auto grid max-w-4xl gap-8">
        {header}
        <EmptyState
          icon={<WifiOff />}
          title={states.accountLoadError.title}
          description={states.accountLoadError.description}
          action={
            <Button variant="secondary" onClick={() => void handleLoadAccount()}>
              <RotateCw />
              Try again
            </Button>
          }
        />
      </div>
    );
  }

  const account = states.account;
  const timeTracking = states.timeTrackingSettings;
  const { timeTrackingResetCount } = states;
  const selectedThemeLabel =
    themeOptions.find((themeOption) => themeOption.theme === account.theme)?.label ?? 'System';

  return (
    <div className="mx-auto grid max-w-4xl gap-8">
      {header}
      <div className="rounded-2xl border border-border bg-background px-5 py-8 shadow-soft sm:px-8">
        <SettingsSection {...settingsSectionTexts.account}>
          <SettingRow
            title={account.name}
            description={account.email}
            control={
              <div className="flex flex-wrap gap-2">
                <Button variant="secondary" size="sm" href={account.manageUrl} leavesApp>
                  Manage your account
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={states.isSigningOut}
                  onClick={() => void events.handleSignOut()}
                >
                  Sign out
                </Button>
              </div>
            }
          />
        </SettingsSection>
        <SettingsSection {...settingsSectionTexts.appearance}>
          <AccentPicker
            selectedAccentColor={account.accentColor}
            onSelectAccentColor={events.handleChooseAccentColor}
          />
          <SettingRow
            title="Mode"
            description="System follows your device."
            control={
              <SegmentedControl
                label="Color mode"
                options={themeOptions.map((themeOption) => themeOption.label)}
                selectedOption={selectedThemeLabel}
                onSelectOption={(chosenLabel) => {
                  const chosenTheme = themeOptions.find(
                    (themeOption) => themeOption.label === chosenLabel,
                  )?.theme;
                  if (chosenTheme !== undefined) events.handleChooseTheme(chosenTheme);
                }}
              />
            }
          />
        </SettingsSection>
        <SettingsSection {...settingsSectionTexts.categories}>
          <CategoryList
            categories={states.categories}
            categoryNameErrors={states.categoryNameErrors}
            newCategoryColor={states.newCategoryColor}
            isAddingCategory={states.isAddingCategory}
            onRenameCategory={(categoryId, enteredName) =>
              void events.handleRenameCategory(categoryId, enteredName)
            }
            onRecolorCategory={(categoryId, chosenColor) =>
              void events.handleRecolorCategory(categoryId, chosenColor)
            }
            onRequestDeleteCategory={events.handleRequestDeleteCategory}
            onChooseNewCategoryColor={events.handleChooseNewCategoryColor}
            onAddCategory={(submitEvent) => void events.handleAddCategory(submitEvent)}
          />
        </SettingsSection>
        <SettingsSection {...settingsSectionTexts.timeTracking}>
          <SettingRow
            title="Check in on running items"
            description="A card asks if you’re still on it once a task passes its estimate."
            control={
              <Switch
                isOn={timeTracking.checkInsEnabled}
                label="Check in on running items"
                onToggle={events.handleToggleCheckIns}
              />
            }
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label="Check in every"
              htmlFor="check-in-interval"
              hint="After the first check-in, this repeats until you finish."
            >
              <MinutesInput
                key={`${timeTracking.checkInIntervalMinutes}-${timeTrackingResetCount}`}
                id="check-in-interval"
                defaultMinutes={timeTracking.checkInIntervalMinutes}
                onCommitMinutes={(minutesText) =>
                  events.handleCommitCheckInMinutes('checkInIntervalMinutes', minutesText)
                }
              />
            </Field>
            <Field
              label="First check-in with no estimate"
              htmlFor="first-check-in"
              hint="Used when a task has no estimate."
            >
              <MinutesInput
                key={`${timeTracking.firstCheckInMinutes}-${timeTrackingResetCount}`}
                id="first-check-in"
                defaultMinutes={timeTracking.firstCheckInMinutes}
                onCommitMinutes={(minutesText) =>
                  events.handleCommitCheckInMinutes('firstCheckInMinutes', minutesText)
                }
              />
            </Field>
          </div>
          <CategoryPicker
            key={`${timeTracking.trackedCategoryId ?? 'none'}-${timeTrackingResetCount}`}
            name="default-tracking-category"
            legend="Category for new tracked events"
            categories={states.categories}
            selectedCategoryId={timeTracking.trackedCategoryId}
            onSelectCategory={events.handleSelectTrackedCategory}
          />
        </SettingsSection>
        <SettingsSection id={WORKING_HOURS_SECTION_ID} {...settingsSectionTexts.workingHours}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Day starts" htmlFor="day-starts">
              <TimeField
                key={`${timeTracking.workingHoursStart}-${timeTrackingResetCount}`}
                id="day-starts"
                label="Day starts"
                value={timeTracking.workingHoursStart}
                minuteStep={1}
                onCommit={(clockTime) =>
                  events.handleCommitWorkingHours('workingHoursStart', clockTime)
                }
              />
            </Field>
            <Field
              label="Day ends"
              htmlFor="day-ends"
              hint="Can end after midnight. The calendar opens at the start."
            >
              <TimeField
                key={`${timeTracking.workingHoursEnd}-${timeTrackingResetCount}`}
                id="day-ends"
                label="Day ends"
                value={timeTracking.workingHoursEnd}
                minuteStep={1}
                onCommit={(clockTime) =>
                  events.handleCommitWorkingHours('workingHoursEnd', clockTime)
                }
              />
            </Field>
          </div>
          <PlanningHoursSetting
            planningHours={timeTracking.planningHours}
            resetCount={timeTrackingResetCount}
            onToggleSameAsWorkingHours={events.handleToggleSameAsWorkingHours}
            onToggleDayOff={events.handleTogglePlanningDayOff}
            onCommitDayTime={events.handleCommitPlanningDayTime}
          />
        </SettingsSection>
        <SettingsSection {...settingsSectionTexts.timeZone}>
          <CalendarTimeZoneSetting
            calendarTimeZone={timeTracking.calendarTimeZone}
            resetCount={timeTrackingResetCount}
            onChooseTimeZone={events.handleChooseCalendarTimeZone}
          />
        </SettingsSection>
        <NotificationsSection
          workingHoursStart={timeTracking.workingHoursStart}
          workingHoursEnd={timeTracking.workingHoursEnd}
          workingHoursSectionId={WORKING_HOURS_SECTION_ID}
        />
        <SettingsSection {...settingsSectionTexts.yourData}>
          <YourDataLinks />
        </SettingsSection>
      </div>
      <DeleteCategoryDialog
        categoryName={
          states.categories.find((category) => category.id === states.deleteTargetCategoryId)
            ?.name ?? null
        }
        isSubmitting={states.submittingDialogId === 'delete-category-dialog'}
        onConfirm={() => void events.handleConfirmDeleteCategory()}
      />
    </div>
  );
};

export default SettingsPage;
