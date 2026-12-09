import { useCallback } from 'react';
import {
  buildAccountsSignInPath,
  readRequestedReturnPath,
} from '@/features/auth/entities/return-path';
import type useSignInStates from '@/features/auth/states/use-sign-in-states';

const useSignInEvents = (states: ReturnType<typeof useSignInStates>) => {
  const { setAccountsSignInPath, setHasFailedSignIn } = states;

  const handleReadSignInAddress = useCallback(() => {
    const locationSearch = window.location.search;
    setAccountsSignInPath(buildAccountsSignInPath(readRequestedReturnPath(locationSearch)));
    setHasFailedSignIn(new URLSearchParams(locationSearch).has('error'));
  }, [setAccountsSignInPath, setHasFailedSignIn]);

  return { handleReadSignInAddress };
};

export default useSignInEvents;
