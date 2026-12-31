import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { beforeEach, expect, test, vi } from 'vitest';
import { SignedOutError } from '@/core/api/api-error';
import createCrashReporter from '@/features/crash-reports/actions/create-crash-reporter';
import CrashMessage from '@/features/crash-reports/components/crash-message';
import CrashReporter from '@/features/crash-reports/components/crash-reporter';
import startBackendServer from '@/test-support/backend-server';

const backendServer = startBackendServer();
let receivedReports: unknown[] = [];

const crashAtColumn = (column: number) =>
  Object.assign(new TypeError('private words'), {
    stack: `at t (${window.location.origin}/_next/static/chunks/ab.js:1:${column})`,
  });

beforeEach(() => {
  receivedReports = [];
  window.history.replaceState(null, '', '/board');
  backendServer.use(
    http.post('/backend/client-errors', async ({ request }) => {
      receivedReports.push(await request.json());
      return new HttpResponse(null, { status: 204 });
    }),
  );
});

test('a broken page says so, takes the focus, and offers another try and the way to Today', async () => {
  const user = userEvent.setup();
  const handleRetry = vi.fn();
  render(<CrashMessage caughtError={crashAtColumn(1)} onRetry={handleRetry} />);

  expect(screen.getByRole('heading', { name: 'Something broke on this page' })).toHaveFocus();
  await user.tab();
  await user.keyboard('{Enter}');

  expect(handleRetry).toHaveBeenCalledOnce();
  expect(screen.getByRole('link', { name: 'Go to Today' })).toHaveAttribute('href', '/today');
  await waitFor(() => expect(receivedReports).toHaveLength(1));
  expect(JSON.stringify(receivedReports)).not.toContain('private');
});

test('an uncaught error and an unhandled rejection on a page are both reported', async () => {
  render(<CrashReporter />);

  window.dispatchEvent(new ErrorEvent('error', { error: crashAtColumn(11) }));
  window.dispatchEvent(
    Object.assign(new Event('unhandledrejection'), { reason: crashAtColumn(12) }),
  );

  await waitFor(() => expect(receivedReports).toHaveLength(2));
});

test('one page load sends at most five reports and never the same one twice', async () => {
  const reportCrash = createCrashReporter();

  await reportCrash(crashAtColumn(1));
  await reportCrash(crashAtColumn(1));
  for (let column = 2; column <= 9; column += 1) await reportCrash(crashAtColumn(column));

  expect(receivedReports).toHaveLength(5);
});

test('a report that fails stays silent, and being signed out is not a crash', async () => {
  let requestCount = 0;
  backendServer.use(
    http.post('/backend/client-errors', () => {
      requestCount += 1;
      return HttpResponse.error();
    }),
  );
  const reportCrash = createCrashReporter();

  await expect(reportCrash(crashAtColumn(1))).resolves.toBeUndefined();
  await expect(reportCrash(new SignedOutError())).resolves.toBeUndefined();

  expect(requestCount).toBe(1);
});
