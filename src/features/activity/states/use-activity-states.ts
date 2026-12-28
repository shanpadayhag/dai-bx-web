import { useState } from 'react';
import type AppError from '@/core/app-error';
import type ActivityEntry from '@/features/activity/entities/activity-entry';

const useActivityStates = () => {
  const [activityEntries, setActivityEntries] = useState<readonly ActivityEntry[] | null>(null);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [loadError, setLoadError] = useState<AppError | null>(null);

  return {
    activityEntries,
    setActivityEntries,
    nextCursor,
    setNextCursor,
    isLoadingMore,
    setIsLoadingMore,
    loadError,
    setLoadError,
  };
};

export default useActivityStates;
