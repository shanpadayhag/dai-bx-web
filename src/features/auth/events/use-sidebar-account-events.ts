import { useCallback } from 'react';
import { forgetAppearance } from '@/core/appearance';
import clearBrowserData from '@/core/browser-data';
import reportAppError from '@/core/report-app-error';
import signOut from '@/features/auth/actions/sign-out';
import type useSidebarAccountStates from '@/features/auth/states/use-sidebar-account-states';

const useSidebarAccountEvents = (states: ReturnType<typeof useSidebarAccountStates>) => {
  const { setIsSigningOut } = states;

  const handleSignOut = useCallback(async () => {
    setIsSigningOut(true);
    try {
      const signOutRedirect = await signOut();
      clearBrowserData();
      forgetAppearance();
      window.location.assign(signOutRedirect);
    } catch (signOutError) {
      setIsSigningOut(false);
      reportAppError(signOutError);
    }
  }, [setIsSigningOut]);

  return { handleSignOut };
};

export default useSidebarAccountEvents;
