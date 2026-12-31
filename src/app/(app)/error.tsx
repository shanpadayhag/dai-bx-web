'use client';

import CrashMessage from '@/features/crash-reports/components/crash-message';

type PageErrorProps = {
  error: unknown;
  retry: () => void;
};

const PageError = ({ error, retry }: PageErrorProps) => (
  <CrashMessage caughtError={error} onRetry={retry} />
);

export default PageError;
