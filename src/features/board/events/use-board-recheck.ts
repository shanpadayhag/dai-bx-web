import { useEffect } from 'react';

const RECHECK_SETTLE_MILLIS = 1_000;
const LONGEST_TIMER_MILLIS = 2_147_483_647;

const useBoardRecheck = (recheckAt: string | null, onRecheck: () => Promise<void>) => {
  useEffect(() => {
    if (recheckAt === null) return;
    const waitMillis = new Date(recheckAt).getTime() - Date.now() + RECHECK_SETTLE_MILLIS;
    const recheckTimerId = window.setTimeout(
      () => void onRecheck(),
      Math.min(Math.max(waitMillis, 0), LONGEST_TIMER_MILLIS),
    );
    return () => window.clearTimeout(recheckTimerId);
  }, [onRecheck, recheckAt]);
};

export default useBoardRecheck;
