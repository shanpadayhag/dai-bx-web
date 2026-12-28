import { useState } from 'react';
import type AppError from '@/core/app-error';
import type { Category } from '@/core/category';
import type { OccurrenceScopeRequest } from '@/core/occurrence-scope';
import type { CalendarView } from '@/features/calendar/entities/calendar-address';
import type { EventTimes } from '@/features/calendar/entities/calendar-drag';
import type { OptimisticCalendar } from '@/features/calendar/entities/optimistic-calendar';
import type ScheduledMove from '@/features/calendar/entities/scheduled-move';
import type { TaskChoice } from '@/features/calendar/entities/task-choice';
import type { TaskGroupChoice } from '@/features/calendar/components/event-task-field';
import type TimeTrackingSettings from '@/features/tracking/entities/time-tracking-settings';

const useCalendarStates = () => {
  const [calendarView, setCalendarView] = useState<CalendarView>('week');
  const [anchorDate, setAnchorDate] = useState<string | null>(null);
  const [categories, setCategories] = useState<readonly Category[]>([]);
  const [timeTrackingSettings, setTimeTrackingSettings] = useState<TimeTrackingSettings | null>(
    null,
  );
  const [optimisticCalendar, setOptimisticCalendar] = useState<OptimisticCalendar | null>(null);
  const [scheduledMoves, setScheduledMoves] = useState<readonly ScheduledMove[]>([]);
  const [pageLoadError, setPageLoadError] = useState<AppError | null>(null);
  const [isLoadingRange, setIsLoadingRange] = useState(false);
  const [rangeLoadError, setRangeLoadError] = useState<AppError | null>(null);
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [jumpedEventId, setJumpedEventId] = useState<string | null>(null);
  const [newEventDraft, setNewEventDraft] = useState<EventTimes | null>(null);
  const [isSavingNewEvent, setIsSavingNewEvent] = useState(false);
  const [occurrenceScopeRequest, setOccurrenceScopeRequest] =
    useState<OccurrenceScopeRequest | null>(null);
  const [now, setNow] = useState(() => new Date());
  const [taskGroupChoices, setTaskGroupChoices] = useState<readonly TaskGroupChoice[] | null>(null);
  const [taskGroupsLoadError, setTaskGroupsLoadError] = useState<AppError | null>(null);
  const [taskErrorsByGroupId, setTaskErrorsByGroupId] = useState<
    Readonly<Record<string, AppError>>
  >({});
  const [taskChoicesByGroupId, setTaskChoicesByGroupId] = useState<
    Readonly<Record<string, readonly TaskChoice[]>>
  >({});

  return {
    calendarView,
    setCalendarView,
    anchorDate,
    setAnchorDate,
    categories,
    setCategories,
    timeTrackingSettings,
    setTimeTrackingSettings,
    optimisticCalendar,
    setOptimisticCalendar,
    scheduledMoves,
    setScheduledMoves,
    pageLoadError,
    setPageLoadError,
    isLoadingRange,
    setIsLoadingRange,
    rangeLoadError,
    setRangeLoadError,
    selectedEventId,
    setSelectedEventId,
    jumpedEventId,
    setJumpedEventId,
    newEventDraft,
    setNewEventDraft,
    isSavingNewEvent,
    setIsSavingNewEvent,
    occurrenceScopeRequest,
    setOccurrenceScopeRequest,
    now,
    setNow,
    taskGroupChoices,
    setTaskGroupChoices,
    taskGroupsLoadError,
    setTaskGroupsLoadError,
    taskErrorsByGroupId,
    setTaskErrorsByGroupId,
    taskChoicesByGroupId,
    setTaskChoicesByGroupId,
  };
};

export default useCalendarStates;
