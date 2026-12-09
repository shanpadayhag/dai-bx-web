import { useState } from 'react';
import { APP_HOME_PATH, buildAccountsSignInPath } from '@/features/auth/entities/return-path';

const useSignInStates = () => {
  const [accountsSignInPath, setAccountsSignInPath] = useState(
    buildAccountsSignInPath(APP_HOME_PATH),
  );
  const [hasFailedSignIn, setHasFailedSignIn] = useState(false);

  return { accountsSignInPath, setAccountsSignInPath, hasFailedSignIn, setHasFailedSignIn };
};

export default useSignInStates;
