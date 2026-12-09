'use client';

import { useEffect } from 'react';
import Button from '@/core/components/atoms/button';
import AuthFrame from '@/features/auth/components/auth-frame';
import SignedInRedirect from '@/features/auth/components/signed-in-redirect';
import useSignInEvents from '@/features/auth/events/use-sign-in-events';
import useSignInStates from '@/features/auth/states/use-sign-in-states';

const SignInPage = () => {
  const states = useSignInStates();
  const { handleReadSignInAddress } = useSignInEvents(states);

  useEffect(() => {
    handleReadSignInAddress();
  }, [handleReadSignInAddress]);

  return (
    <>
      <SignedInRedirect />
      <AuthFrame
        title="Welcome back"
        description="DaiBX signs you in with Accounts, the one account for DaiBX, Study Aid and Savings Tracker."
        footer="New here? Choose Create an account on the next page."
      >
        <div className="grid gap-4">
          {states.hasFailedSignIn ? (
            <p role="alert" className="text-sm font-medium text-danger">
              We couldn’t sign you in. Please try again.
            </p>
          ) : null}
          <Button size="lg" className="w-full" href={states.accountsSignInPath} leavesApp>
            Continue with Accounts
          </Button>
        </div>
      </AuthFrame>
    </>
  );
};

export default SignInPage;
