import { useCallback, useEffect, useRef } from 'react';
import type AppError from '@/core/app-error';
import reportAppError from '@/core/report-app-error';
import toAppError from '@/core/to-app-error';
import findActivity from '@/features/activity/actions/find-activity';
import findCalendarEvents from '@/features/calendar/actions/find-calendar-events';
import { dayRange } from '@/features/calendar/entities/calendar-range';
import findCategories from '@/features/categories/actions/find-categories';
import findAccount from '@/features/settings/actions/find-account';
import setTaskDone from '@/features/tasks/actions/set-task-done';
import findUpNext from '@/features/today/actions/find-up-next';
import { dayStartIn, nextMidnightIn, todayDateIn } from '@/features/today/entities/today-day';
import type { TodayListName } from '@/features/today/states/use-today-states';
import type useTodayStates from '@/features/today/states/use-today-states';

const RUNNING_CLOCK_MILLIS = 1_000;
const IDLE_CLOCK_MILLIS = 30_000;
const CHANGE_SETTLE_MILLIS = 1_000;
const LONGEST_TIMER_MILLIS = 2_147_483_647;

type TodayEventsInputs = {
  calendarTimeZone: string;
  trackingRevision: number;
  hasRunningItems: boolean;
  handleReloadTracking: () => void;
};

const waitUntil = (moment: Date): number =>
  Math.max(Math.min(moment.getTime() - Date.now() + CHANGE_SETTLE_MILLIS, LONGEST_TIMER_MILLIS), 0);

const useTodayEvents = (
  states: ReturnType<typeof useTodayStates>,
  { calendarTimeZone, trackingRevision, hasRunningItems, handleReloadTracking }: TodayEventsInputs,
) => {
  const {
    upNext,
    now,
    setAccountName,
    setCategories,
    setEventRecords,
    setUpNext,
    setActivityEntries,
    setLoadErrors,
    setNow,
  } = states;
  const loadedListNamesRef = useRef(new Set<TodayListName>());
  const todayDate = todayDateIn(now, calendarTimeZone);

  const loadList = useCallback(
    async <LoadedList>(
      listName: TodayListName,
      findList: () => Promise<LoadedList>,
      showList: (loadedList: LoadedList) => void,
    ) => {
      const showLoadError = (loadError: AppError | null) =>
        setLoadErrors((currentErrors) =>
          currentErrors[listName] === loadError
            ? currentErrors
            : { ...currentErrors, [listName]: loadError },
        );
      showLoadError(null);
      try {
        showList(await findList());
        loadedListNamesRef.current.add(listName);
      } catch (loadError) {
        if (loadedListNamesRef.current.has(listName)) reportAppError(loadError);
        else showLoadError(toAppError(loadError));
      }
    },
    [setLoadErrors],
  );

  const handleLoadUpNext = useCallback(
    () => loadList('upNext', findUpNext, setUpNext),
    [loadList, setUpNext],
  );

  const handleLoadEvents = useCallback(
    () =>
      loadList(
        'eventRecords',
        () => findCalendarEvents(dayRange(todayDate, calendarTimeZone)),
        (calendarRange) => setEventRecords(calendarRange.events),
      ),
    [calendarTimeZone, loadList, setEventRecords, todayDate],
  );

  const handleLoadActivity = useCallback(
    () =>
      loadList(
        'activityEntries',
        () => findActivity({ since: dayStartIn(todayDate, calendarTimeZone) }),
        (activityPage) => setActivityEntries(activityPage.entries),
      ),
    [calendarTimeZone, loadList, setActivityEntries, todayDate],
  );

  const handleLoadDay = useCallback(async () => {
    await Promise.all([handleLoadEvents(), handleLoadUpNext(), handleLoadActivity()]);
  }, [handleLoadActivity, handleLoadEvents, handleLoadUpNext]);

  const handleTickTask = useCallback(
    async (taskId: string) => {
      setUpNext((currentUpNext) =>
        currentUpNext === null
          ? null
          : {
              ...currentUpNext,
              tasks: currentUpNext.tasks.filter((upNextTask) => upNextTask.taskId !== taskId),
            },
      );
      try {
        await setTaskDone({ taskId, isDone: true });
        if (hasRunningItems) handleReloadTracking();
      } catch (tickError) {
        reportAppError(tickError);
      }
      await handleLoadDay();
    },
    [handleLoadDay, handleReloadTracking, hasRunningItems, setUpNext],
  );

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const [account, loadedCategories] = await Promise.all([findAccount(), findCategories()]);
        setAccountName(account.name);
        setCategories(loadedCategories);
      } catch (loadError) {
        reportAppError(loadError);
      }
    };
    void loadProfile();
  }, [setAccountName, setCategories]);

  useEffect(() => {
    void handleLoadDay();
  }, [handleLoadDay, trackingRevision]);

  useEffect(() => {
    const clockTimer = window.setInterval(
      () => setNow(new Date()),
      hasRunningItems ? RUNNING_CLOCK_MILLIS : IDLE_CLOCK_MILLIS,
    );
    return () => window.clearInterval(clockTimer);
  }, [hasRunningItems, setNow]);

  useEffect(() => {
    const midnightTimer = window.setTimeout(
      () => setNow(new Date()),
      waitUntil(nextMidnightIn(new Date(), calendarTimeZone)),
    );
    return () => window.clearTimeout(midnightTimer);
  }, [calendarTimeZone, setNow, todayDate]);

  const refreshAt = upNext?.refreshAt ?? null;
  useEffect(() => {
    if (refreshAt === null) return;
    const refreshTimer = window.setTimeout(() => void handleLoadUpNext(), waitUntil(refreshAt));
    return () => window.clearTimeout(refreshTimer);
  }, [handleLoadUpNext, refreshAt]);

  useEffect(() => {
    const refreshWhenShown = () => {
      if (document.visibilityState === 'visible') {
        setNow(new Date());
        void handleLoadDay();
      }
    };
    document.addEventListener('visibilitychange', refreshWhenShown);
    return () => document.removeEventListener('visibilitychange', refreshWhenShown);
  }, [handleLoadDay, setNow]);

  return {
    todayDate,
    handleTickTask: (taskId: string) => void handleTickTask(taskId),
    handleReloadEvents: () => void handleLoadEvents(),
    handleReloadUpNext: () => void handleLoadUpNext(),
    handleReloadActivity: () => void handleLoadActivity(),
  };
};

export default useTodayEvents;
