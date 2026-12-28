import { useCallback, useSyncExternalStore } from 'react';

export const COMPUTER_WIDTH_QUERY = '(min-width: 1024px)';
export const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

const useMediaQuery = (mediaQuery: string): boolean => {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const queryList = window.matchMedia(mediaQuery);
      queryList.addEventListener('change', onChange);
      return () => queryList.removeEventListener('change', onChange);
    },
    [mediaQuery],
  );
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(mediaQuery).matches,
    () => false,
  );
};

export default useMediaQuery;
