'use client';

import { RotateCw } from 'lucide-react';
import { useEffect, useRef } from 'react';
import Button from '@/core/components/atoms/button';
import reportCrash from '@/features/crash-reports/actions/report-crash';

type CrashMessageProps = {
  caughtError: unknown;
  onRetry: () => void;
};

const CrashMessage = ({ caughtError, onRetry }: CrashMessageProps) => {
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    void reportCrash(caughtError);
  }, [caughtError]);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  return (
    <div className="mx-auto grid max-w-md justify-items-center gap-6 py-16 text-center">
      <div className="grid gap-2">
        <h1
          ref={headingRef}
          tabIndex={-1}
          className="text-2xl font-medium tracking-[-0.03em] text-balance text-foreground outline-none"
        >
          Something broke on this page
        </h1>
        <p className="text-muted-foreground">
          What you saved is safe. Try again, and if it keeps happening, start from Today.
        </p>
      </div>
      <div className="flex flex-wrap justify-center gap-3">
        <Button onClick={onRetry}>
          <RotateCw />
          Try again
        </Button>
        <Button variant="secondary" href="/today" leavesApp>
          Go to Today
        </Button>
      </div>
    </div>
  );
};

export default CrashMessage;
