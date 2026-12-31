'use client';

import { useEffect } from 'react';
import reportCrash from '@/features/crash-reports/actions/report-crash';

const handleUncaughtError = (errorEvent: ErrorEvent) => {
  void reportCrash(errorEvent.error);
};

const handleUnhandledRejection = (rejectionEvent: PromiseRejectionEvent) => {
  void reportCrash(rejectionEvent.reason);
};

const CrashReporter = () => {
  useEffect(() => {
    window.addEventListener('error', handleUncaughtError);
    window.addEventListener('unhandledrejection', handleUnhandledRejection);
    return () => {
      window.removeEventListener('error', handleUncaughtError);
      window.removeEventListener('unhandledrejection', handleUnhandledRejection);
    };
  }, []);

  return null;
};

export default CrashReporter;
