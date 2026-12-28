import { act, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { announceProfileChange } from '@/core/profile-change';
import SessionGate from '@/features/auth/components/session-gate';
import SidebarAccount from '@/features/auth/components/sidebar-account';
import startBackendServer from '@/test-support/backend-server';
import renderWithToaster from '@/test-support/render-with-toaster';

const routerReplace = vi.hoisted(() => vi.fn());
const stableRouter = vi.hoisted(() => ({ push: vi.fn(), replace: routerReplace }));
const signOutRedirect = 'https://accounts.example.test/oauth/end-session?id_token_hint=token';
const locationAssign = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => stableRouter }));

const backendServer = startBackendServer();

beforeEach(() => {
  window.history.pushState({}, '', '/today');
  backendServer.use(
    http.get('/backend/auth/session', () =>
      HttpResponse.json({
        user: {
          name: 'Shan Padayhag',
          email: 'shan@daibx.test',
          accentColor: 'blue',
          theme: 'system',
        },
      }),
    ),
  );
});
afterEach(() => {
  routerReplace.mockReset();
  locationAssign.mockReset();
  vi.unstubAllGlobals();
  window.localStorage.clear();
  window.sessionStorage.clear();
});

const renderSignedInSidebar = () =>
  renderWithToaster(
    <SessionGate openingScreen={null}>
      <SidebarAccount />
    </SessionGate>,
  );

test('the sidebar shows who is signed in', async () => {
  renderSignedInSidebar();

  expect(await screen.findByText('Shan Padayhag')).toBeInTheDocument();
  expect(screen.getByText('shan@daibx.test')).toBeInTheDocument();
  expect(screen.getByText('SP')).toBeInTheDocument();
});

test('signing out from the sidebar ends the session and follows Accounts’ sign-out address', async () => {
  let signOutRequestCount = 0;
  backendServer.use(
    http.post('/backend/auth/sign-out', () => {
      signOutRequestCount += 1;
      return HttpResponse.json({ redirect: signOutRedirect });
    }),
  );
  const user = userEvent.setup();
  vi.stubGlobal('location', { ...window.location, assign: locationAssign });
  renderSignedInSidebar();

  await user.click(await screen.findByRole('button', { name: 'Sign out' }));

  await vi.waitFor(() => expect(locationAssign).toHaveBeenCalledWith(signOutRedirect));
  expect(signOutRequestCount).toBe(1);
});

test('signing out leaves no DaiBX data in the browser', async () => {
  backendServer.use(
    http.post('/backend/auth/sign-out', () => HttpResponse.json({ redirect: signOutRedirect })),
  );
  const user = userEvent.setup();
  vi.stubGlobal('location', { ...window.location, assign: locationAssign });
  renderSignedInSidebar();
  await screen.findByText('Shan Padayhag');
  window.localStorage.setItem('daibx:last-board-id', 'board-1');
  window.localStorage.setItem('daibx:last-task-group-id', 'group-1');
  window.sessionStorage.setItem('daibx:calendar-view', 'week');

  await user.click(screen.getByRole('button', { name: 'Sign out' }));

  await vi.waitFor(() => expect(locationAssign).toHaveBeenCalledWith(signOutRedirect));
  expect(Object.keys(window.localStorage)).toEqual([]);
  expect(Object.keys(window.sessionStorage)).toEqual([]);
});

test('a name changed in settings shows in the sidebar straight away', async () => {
  renderSignedInSidebar();
  await screen.findByText('Shan Padayhag');

  act(() => announceProfileChange({ name: 'Shan P.' }));

  expect(await screen.findByText('Shan P.')).toBeInTheDocument();
});
