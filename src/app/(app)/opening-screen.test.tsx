import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { beforeEach, expect, test, vi } from 'vitest';
import OpeningScreen from '@/app/(app)/opening-screen';
import SessionGate from '@/features/auth/components/session-gate';
import startBackendServer from '@/test-support/backend-server';

const currentPath = vi.hoisted(() => ({ value: '/tasks' }));
const stableRouter = vi.hoisted(() => ({ replace: vi.fn() }));
vi.mock('next/navigation', () => ({
  useRouter: () => stableRouter,
  usePathname: () => currentPath.value,
}));

const server = startBackendServer();
let requestedPaths: string[] = [];

beforeEach(() => {
  requestedPaths = [];
  stableRouter.replace.mockReset();
  server.events.removeAllListeners();
  server.events.on('request:start', ({ request }) => {
    requestedPaths.push(new URL(request.url).pathname);
  });
});

const openAt = (path: string) => {
  currentPath.value = path;
  window.history.pushState({}, '', path);
  return render(
    <SessionGate openingScreen={<OpeningScreen />}>
      <p>The page itself</p>
    </SessionGate>,
  );
};

const signedInAnswer = () =>
  HttpResponse.json({
    user: { name: 'Sample Person', email: 'sample@daibx.test', accentColor: 'blue', theme: 'dark' },
  });

test.each([
  ['/today', 'Loading your day'],
  ['/tasks', 'Loading your tasks'],
  ['/board', 'Loading your board'],
  ['/calendar', 'Loading your calendar'],
  ['/activity', 'Loading your activity'],
  ['/settings', 'Loading your settings'],
])('opening %s shows the app around that page’s skeleton', async (path, loadingSentence) => {
  let answerSession = () => {};
  const heldAnswer = new Promise<void>((resolve) => {
    answerSession = resolve;
  });
  server.use(
    http.get('/backend/auth/session', async () => {
      await heldAnswer;
      return signedInAnswer();
    }),
  );

  openAt(path);

  expect(screen.getAllByRole('status')).toHaveLength(1);
  expect(screen.getByRole('status')).toHaveTextContent(loadingSentence);
  expect(screen.getAllByRole('link', { name: 'Tasks' })[0]).toHaveAttribute('href', '/tasks');
  expect(screen.getAllByRole('button', { name: /New task/ })[0]).toBeDisabled();
  await vi.waitFor(() => expect(requestedPaths).toEqual(['/backend/auth/session']));

  answerSession();
  expect(await screen.findByText('The page itself')).toBeInTheDocument();
  expect(screen.queryByText(loadingSentence)).not.toBeInTheDocument();
});

test('a session check that fails still offers another try', async () => {
  let sessionRequestCount = 0;
  server.use(
    http.get('/backend/auth/session', () => {
      sessionRequestCount += 1;
      return sessionRequestCount === 1
        ? HttpResponse.json({ error: 'internal server error' }, { status: 500 })
        : signedInAnswer();
    }),
  );
  const user = userEvent.setup();

  openAt('/tasks');
  await user.click(await screen.findByRole('button', { name: 'Try again' }));

  expect(await screen.findByText('The page itself')).toBeInTheDocument();
});
