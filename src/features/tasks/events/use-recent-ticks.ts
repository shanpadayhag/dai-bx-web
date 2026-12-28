import { useCallback, useEffect, useRef, type Dispatch, type SetStateAction } from 'react';

export const RECENT_TICK_MILLIS = 5_000;

const useRecentTicks = (setRecentlyTickedIds: Dispatch<SetStateAction<ReadonlySet<string>>>) => {
  const timerIdsRef = useRef(new Map<string, number>());

  const forgetTicks = useCallback(
    (taskIds: readonly string[]) => {
      for (const taskId of taskIds) {
        window.clearTimeout(timerIdsRef.current.get(taskId));
        timerIdsRef.current.delete(taskId);
      }
      setRecentlyTickedIds(
        (currentIds) => new Set([...currentIds].filter((taskId) => !taskIds.includes(taskId))),
      );
    },
    [setRecentlyTickedIds],
  );

  const rememberTicks = useCallback(
    (taskIds: readonly string[]) => {
      setRecentlyTickedIds((currentIds) => new Set([...currentIds, ...taskIds]));
      for (const taskId of taskIds) {
        window.clearTimeout(timerIdsRef.current.get(taskId));
        timerIdsRef.current.set(
          taskId,
          window.setTimeout(() => forgetTicks([taskId]), RECENT_TICK_MILLIS),
        );
      }
    },
    [forgetTicks, setRecentlyTickedIds],
  );

  useEffect(() => {
    const timerIds = timerIdsRef.current;
    return () => {
      for (const timerId of timerIds.values()) window.clearTimeout(timerId);
      timerIds.clear();
    };
  }, []);

  return { rememberTicks, forgetTicks };
};

export default useRecentTicks;
