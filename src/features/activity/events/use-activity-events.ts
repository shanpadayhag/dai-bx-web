import { useCallback } from 'react';
import reportAppError from '@/core/report-app-error';
import toAppError from '@/core/to-app-error';
import findActivity from '@/features/activity/actions/find-activity';
import type useActivityStates from '@/features/activity/states/use-activity-states';

const ACTIVITY_PAGE_SIZE = 50;

const useActivityEvents = (states: ReturnType<typeof useActivityStates>) => {
  const { nextCursor, setActivityEntries, setNextCursor, setIsLoadingMore, setLoadError } = states;

  const handleLoadFirstPage = useCallback(async () => {
    setLoadError(null);
    try {
      const activityPage = await findActivity({ limit: ACTIVITY_PAGE_SIZE });
      setActivityEntries(activityPage.entries);
      setNextCursor(activityPage.nextCursor);
    } catch (loadError) {
      setLoadError(toAppError(loadError));
    }
  }, [setActivityEntries, setLoadError, setNextCursor]);

  const handleLoadMore = useCallback(async () => {
    if (nextCursor === null) return;
    setIsLoadingMore(true);
    try {
      const activityPage = await findActivity({ cursor: nextCursor, limit: ACTIVITY_PAGE_SIZE });
      setActivityEntries((currentEntries) => [...(currentEntries ?? []), ...activityPage.entries]);
      setNextCursor(activityPage.nextCursor);
    } catch (loadError) {
      reportAppError(loadError);
    } finally {
      setIsLoadingMore(false);
    }
  }, [nextCursor, setActivityEntries, setIsLoadingMore, setNextCursor]);

  return { handleLoadFirstPage, handleLoadMore };
};

export default useActivityEvents;
