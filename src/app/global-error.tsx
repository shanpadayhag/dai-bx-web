'use client';

import { useEffect } from 'react';
import { applyStoredAppearance } from '@/core/appearance';
import CrashMessage from '@/features/crash-reports/components/crash-message';
import FONT_VARIABLES from '@/core/styles/font-variables';
import '@/core/styles/globals.css';

type GlobalErrorProps = {
  error: unknown;
};

const GlobalError = ({ error }: GlobalErrorProps) => {
  useEffect(() => applyStoredAppearance(), []);

  return (
    <html lang="en" className={FONT_VARIABLES}>
      <body className="grid min-h-dvh place-content-center px-4">
        <title>Something broke · DaiBX</title>
        <main>
          <CrashMessage caughtError={error} onRetry={() => window.location.reload()} />
        </main>
      </body>
    </html>
  );
};

export default GlobalError;
