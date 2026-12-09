'use client';

import { RotateCw, WifiOff } from 'lucide-react';
import { useEffect } from 'react';
import type { ThemeMode } from '@/core/appearance';
import Button from '@/core/components/atoms/button';
import Input from '@/core/components/atoms/input';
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
import SettingsSection from '@/features/settings/components/settings-section';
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
    return (
      <div className="mx-auto grid max-w-4xl gap-8">
        {header}
        {states.accountLoadError === null ? (
          <p role="status" className="text-sm text-muted-foreground">
            Loading your settings…
          </p>
        ) : (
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
        )}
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
        <SettingsSection
          title="Account"
          description="Your name, email, password, authenticator, devices and deleting the account live in Accounts, the one sign-in for DaiBX and its sister apps."
        >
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
        <SettingsSection
          title="Appearance"
          description="Blue is the default. The accent colors buttons, selection and tracked events."
        >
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
        <SettingsSection
          title="Categories"
          description="Make as many as you need, in any color. Every calendar event belongs to one, and its color shows on the calendar."
        >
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
        <SettingsSection
          title="Time tracking"
          description="Starting a task or a card creates a calendar event. Finishing it sets the end."
        >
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
        <SettingsSection
          id={WORKING_HOURS_SECTION_ID}
          title="Working hours"
          description="The calendar opens on these hours and the planner fills them first."
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Day starts" htmlFor="day-starts">
              <Input
                key={`${timeTracking.workingHoursStart}-${timeTrackingResetCount}`}
                id="day-starts"
                type="time"
                defaultValue={timeTracking.workingHoursStart}
                onBlur={(blurEvent) => {
                  if (blurEvent.currentTarget.value === timeTracking.workingHoursStart) return;
                  events.handleCommitWorkingHours(
                    'workingHoursStart',
                    blurEvent.currentTarget.value,
                  );
                }}
              />
            </Field>
            <Field
              label="Day ends"
              htmlFor="day-ends"
              hint="Can end after midnight. The calendar opens at the start."
            >
              <Input
                key={`${timeTracking.workingHoursEnd}-${timeTrackingResetCount}`}
                id="day-ends"
                type="time"
                defaultValue={timeTracking.workingHoursEnd}
                onBlur={(blurEvent) => {
                  if (blurEvent.currentTarget.value === timeTracking.workingHoursEnd) return;
                  events.handleCommitWorkingHours('workingHoursEnd', blurEvent.currentTarget.value);
                }}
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
        <SettingsSection
          title="Time zone"
          description="The calendar shows every event, flag and day in this zone, so days run midnight to midnight there."
        >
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
