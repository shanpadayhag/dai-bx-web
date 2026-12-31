import { pickTime } from '@/test-support/pick-values';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { forgetAppearance } from '@/core/appearance';
import SettingsPage from '@/features/settings/pages/settings-page';
import TrackingProvider from '@/features/tracking/components/tracking-provider';
import type TimeTrackingSettings from '@/features/tracking/entities/time-tracking-settings';
import startBackendServer from '@/test-support/backend-server';
import holdAnswers from '@/test-support/hold-answers';
import serverProblem from '@/test-support/server-problem';
import renderWithToaster from '@/test-support/render-with-toaster';

const routerReplace = vi.hoisted(() => vi.fn());
const stableRouter = vi.hoisted(() => ({ push: vi.fn(), replace: routerReplace }));
vi.mock('next/navigation', () => ({ useRouter: () => stableRouter }));

const backendServer = startBackendServer();

const storedAccount = {
  name: 'Shan Padayhag',
  email: 'shan@daibx.test',
  accentColor: 'blue',
  theme: 'system',
  manageUrl: 'https://accounts.example.test/account',
};

const storedCategories = [
  { id: 'category-goals', name: 'Goals', color: '#7c95bd' },
  { id: 'category-studies', name: 'Studies', color: '#be7e86' },
];

const storedTimeTrackingSettings: TimeTrackingSettings = {
  checkInsEnabled: true,
  checkInIntervalMinutes: 30,
  firstCheckInMinutes: 30,
  workingHoursStart: '16:00',
  workingHoursEnd: '02:00',
  trackedCategoryId: null,
  calendarTimeZone: null,
  planningHours: null,
};

let currentAccount = storedAccount;
let currentTimeTrackingSettings = storedTimeTrackingSettings;
let timeTrackingPatches: unknown[] = [];

beforeEach(() => {
  currentAccount = structuredClone(storedAccount);
  currentTimeTrackingSettings = structuredClone(storedTimeTrackingSettings);
  timeTrackingPatches = [];
  backendServer.use(
    http.get('/backend/account/time-tracking', () =>
      HttpResponse.json(currentTimeTrackingSettings),
    ),
    http.patch('/backend/account/time-tracking', async ({ request }) => {
      const timeTrackingPatch = (await request.json()) as Partial<TimeTrackingSettings>;
      timeTrackingPatches.push(timeTrackingPatch);
      currentTimeTrackingSettings = { ...currentTimeTrackingSettings, ...timeTrackingPatch };
      return HttpResponse.json(currentTimeTrackingSettings);
    }),
    http.get('/backend/account', () => HttpResponse.json(currentAccount)),
    http.get('/backend/categories', () => HttpResponse.json(storedCategories)),
    http.get('/backend/account/notifications', () =>
      HttpResponse.json({
        applicationServerKey: 'server-key',
        checkIns: true,
        scheduleRuns: true,
        blocksStarting: true,
        quietOutsideWorkingHours: true,
        devices: [],
      }),
    ),
  );
});
afterEach(() => {
  routerReplace.mockReset();
  vi.unstubAllGlobals();
  forgetAppearance();
});

const captureRequest = (
  requestMethod: 'post' | 'patch',
  requestPath: string,
  answer: () => Response,
) => {
  let receivedBody: unknown;
  backendServer.use(
    http[requestMethod](requestPath, async ({ request }) => {
      receivedBody = await request.json();
      return answer();
    }),
  );
  return () => receivedBody;
};

const openSettings = async () => {
  const user = userEvent.setup();
  renderWithToaster(<SettingsPage />);
  await screen.findByText('shan@daibx.test');
  return user;
};

test('the account section names the person and links to Accounts to manage it', async () => {
  await openSettings();

  expect(screen.getByText('Shan Padayhag')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Manage your account' })).toHaveAttribute(
    'href',
    'https://accounts.example.test/account',
  );
  expect(screen.queryByLabelText(/password/i)).toBeNull();
});

test('the data section leads to the privacy, terms and security pages', async () => {
  await openSettings();

  expect(screen.getByRole('link', { name: 'Privacy' })).toHaveAttribute('href', '/privacy');
  expect(screen.getByRole('link', { name: 'Terms' })).toHaveAttribute(
    'href',
    'https://sp-account.vercel.app/terms',
  );
  expect(screen.getByRole('link', { name: 'Security' })).toHaveAttribute('href', '/security');
});

test('a link to a section brings that section into view once the settings load', async () => {
  const scrollIntoView = vi.fn();
  Element.prototype.scrollIntoView = scrollIntoView;
  window.history.replaceState(null, '', '/settings#notifications');

  await openSettings();

  await waitFor(() => expect(scrollIntoView).toHaveBeenCalledTimes(1));
  expect(scrollIntoView.mock.contexts[0]).toBe(document.getElementById('notifications'));
  window.history.replaceState(null, '', '/settings');
});

test('choosing an accent saves it and recolors the page at once', async () => {
  const readPatch = captureRequest('patch', '/backend/account', () =>
    HttpResponse.json({ ...storedAccount, accentColor: 'teal' }),
  );
  const user = await openSettings();

  await user.click(screen.getByRole('radio', { name: /Teal/ }));

  expect(document.documentElement.dataset.accent).toBe('teal');
  await vi.waitFor(() => expect(readPatch()).toEqual({ accentColor: 'teal' }));
  expect(screen.getByRole('radio', { name: /Teal/ })).toHaveAttribute('aria-checked', 'true');
});

test('choosing dark mode saves it and switches the page at once', async () => {
  const readPatch = captureRequest('patch', '/backend/account', () =>
    HttpResponse.json({ ...storedAccount, theme: 'dark' }),
  );
  const user = await openSettings();

  await user.click(screen.getByRole('radio', { name: 'Dark' }));

  expect(document.documentElement.dataset.theme).toBe('dark');
  await vi.waitFor(() => expect(readPatch()).toEqual({ theme: 'dark' }));
});

test('an appearance change the backend refuses is undone and explained', async () => {
  captureRequest('patch', '/backend/account', () =>
    HttpResponse.json({ error: 'internal server error' }, { status: 500 }),
  );
  const user = await openSettings();

  await user.click(screen.getByRole('radio', { name: /Violet/ }));

  expect(await screen.findByText('Internal server error.')).toBeInTheDocument();
  expect(document.documentElement.dataset.accent).toBeUndefined();
  expect(screen.getByRole('radio', { name: /Blue/ })).toHaveAttribute('aria-checked', 'true');
});

test('two quick appearance changes both stick', async () => {
  backendServer.use(
    http.patch('/backend/account', async ({ request }) => {
      const profileChanges = (await request.json()) as Record<string, string>;
      currentAccount = { ...currentAccount, ...profileChanges };
      return HttpResponse.json(currentAccount);
    }),
  );
  const user = await openSettings();

  await Promise.all([
    user.click(screen.getByRole('radio', { name: /Teal/ })),
    user.click(screen.getByRole('radio', { name: 'Dark' })),
  ]);

  await vi.waitFor(() => {
    expect(document.documentElement.dataset.accent).toBe('teal');
    expect(document.documentElement.dataset.theme).toBe('dark');
  });
});

test('signing out follows Accounts’ sign-out address and forgets this browser’s appearance', async () => {
  const signOutRedirect =
    'https://accounts.example.test/oauth/end-session?id_token_hint=token&post_logout_redirect_uri=https%3A%2F%2Fdaibx.test%2Fsign-in';
  captureRequest('post', '/backend/auth/sign-out', () =>
    HttpResponse.json({ redirect: signOutRedirect }),
  );
  window.localStorage.setItem(
    'daibx:appearance',
    JSON.stringify({ accentColor: 'teal', theme: 'dark' }),
  );
  const user = await openSettings();
  const locationAssign = vi.fn();
  vi.stubGlobal('location', { ...window.location, assign: locationAssign });

  await user.click(screen.getByRole('button', { name: 'Sign out' }));

  await vi.waitFor(() => expect(locationAssign).toHaveBeenCalledWith(signOutRedirect));
  expect(window.localStorage.getItem('daibx:appearance')).toBeNull();
});

test('the categories section lists the categories from the API', async () => {
  await openSettings();

  expect(screen.getByRole('textbox', { name: 'Rename Goals' })).toHaveValue('Goals');
  expect(screen.getByRole('textbox', { name: 'Rename Studies' })).toHaveValue('Studies');
});

test('adding a category sends its trimmed name and color and lists it', async () => {
  const readCreateBody = captureRequest('post', '/backend/categories', () =>
    HttpResponse.json({ id: 'category-health', name: 'Health', color: '#8fae9a' }, { status: 201 }),
  );
  const user = await openSettings();

  await user.type(screen.getByRole('textbox', { name: 'New category name' }), '  Health  ');
  await user.click(screen.getByRole('button', { name: 'Add category' }));

  expect(await screen.findByRole('textbox', { name: 'Rename Health' })).toHaveValue('Health');
  expect(readCreateBody()).toEqual({ name: 'Health', color: '#8fae9a' });
  expect(screen.getByRole('textbox', { name: 'New category name' })).toHaveValue('');
});

test('a name already in use shows under the new category field', async () => {
  backendServer.use(
    http.post('/backend/categories', () =>
      HttpResponse.json({ error: 'you already have a category with that name' }, { status: 409 }),
    ),
  );
  const user = await openSettings();

  await user.type(screen.getByRole('textbox', { name: 'New category name' }), 'goals');
  await user.click(screen.getByRole('button', { name: 'Add category' }));

  expect(await screen.findByText('You already have a category with that name.')).toBeVisible();
  expect(screen.getByRole('textbox', { name: 'New category name' })).toHaveAttribute(
    'aria-invalid',
    'true',
  );
});

test('renaming a category saves on Enter and a clash shows on its row', async () => {
  const readRenameBody = captureRequest('patch', '/backend/categories/category-studies', () =>
    HttpResponse.json({ id: 'category-studies', name: 'Chinese', color: '#be7e86' }),
  );
  const user = await openSettings();
  const studiesNameInput = screen.getByRole('textbox', { name: 'Rename Studies' });

  await user.clear(studiesNameInput);
  await user.type(studiesNameInput, 'Chinese{Enter}');

  expect(await screen.findByRole('textbox', { name: 'Rename Chinese' })).toHaveValue('Chinese');
  expect(readRenameBody()).toEqual({ name: 'Chinese' });

  backendServer.use(
    http.patch('/backend/categories/category-goals', () =>
      HttpResponse.json({ error: 'you already have a category with that name' }, { status: 409 }),
    ),
  );
  const goalsNameInput = screen.getByRole('textbox', { name: 'Rename Goals' });
  await user.clear(goalsNameInput);
  await user.type(goalsNameInput, 'Chinese{Enter}');

  expect(await screen.findByText('You already have a category with that name.')).toBeVisible();
  expect(goalsNameInput).toHaveAttribute('aria-invalid', 'true');
});

test('choosing a new color saves it', async () => {
  const readRecolorBody = captureRequest('patch', '/backend/categories/category-goals', () =>
    HttpResponse.json({ id: 'category-goals', name: 'Goals', color: '#123456' }),
  );
  await openSettings();
  const goalsColorInput = screen.getByLabelText('Goals color');

  fireEvent.input(goalsColorInput, { target: { value: '#123456' } });
  fireEvent.change(goalsColorInput, { target: { value: '#123456' } });

  await waitFor(() => expect(readRecolorBody()).toEqual({ color: '#123456' }));
});

test('deleting a category asks first, then removes it', async () => {
  let isDeleted = false;
  backendServer.use(
    http.delete('/backend/categories/category-studies', () => {
      isDeleted = true;
      return HttpResponse.json({ status: 'deleted' });
    }),
  );
  const user = await openSettings();

  await user.click(screen.getByRole('button', { name: 'Delete Studies' }));
  const deleteDialog = screen.getByRole('dialog', { name: 'Delete category', hidden: true });
  expect(within(deleteDialog).getByText('Delete “Studies”?')).toBeInTheDocument();
  await user.click(
    within(deleteDialog).getByRole('button', { name: 'Delete category', hidden: true }),
  );

  await waitFor(() =>
    expect(screen.queryByRole('textbox', { name: 'Rename Studies' })).not.toBeInTheDocument(),
  );
  expect(isDeleted).toBe(true);
});

test('the time tracking settings show what is saved, and each change saves', async () => {
  const user = await openSettings();
  const checkInSwitch = screen.getByRole('switch', { name: 'Check in on running items' });
  expect(checkInSwitch).toHaveAttribute('aria-checked', 'true');
  expect(screen.getByRole('button', { name: 'Day ends, 2:00 AM' })).toBeInTheDocument();

  await user.click(checkInSwitch);
  await waitFor(() => expect(checkInSwitch).toHaveAttribute('aria-checked', 'false'));

  const firstCheckInInput = screen.getByLabelText('First check-in with no estimate');
  await user.clear(firstCheckInInput);
  await user.type(firstCheckInInput, '45{Enter}');
  await user.click(screen.getByRole('radio', { name: 'Studies' }));
  await pickTime(user, screen.getByRole('button', { name: /^Day starts, / }), '09:30');

  await waitFor(() =>
    expect(timeTrackingPatches).toEqual([
      { checkInsEnabled: false },
      { firstCheckInMinutes: 45 },
      { trackedCategoryId: 'category-studies' },
      { workingHoursStart: '09:30' },
    ]),
  );
});

test('planning hours start as the working hours, take a custom week with a day off, and go back', async () => {
  const user = await openSettings();
  const sameHoursSwitch = screen.getByRole('switch', { name: 'Plan in my working hours' });
  expect(sameHoursSwitch).toHaveAttribute('aria-checked', 'true');
  expect(screen.queryByRole('list', { name: 'Planning hours' })).toBeNull();

  await user.click(sameHoursSwitch);
  const sundaySwitch = await screen.findByRole('switch', { name: 'Plan on Sunday' });
  await user.click(sundaySwitch);
  await waitFor(() => expect(sundaySwitch).toHaveAttribute('aria-checked', 'false'));
  await pickTime(user, screen.getByRole('button', { name: /^Monday starts, / }), '10:00');
  await waitFor(() => expect(timeTrackingPatches).toHaveLength(3));
  await user.click(screen.getByRole('switch', { name: 'Plan in my working hours' }));

  const workingDay = {
    start: '16:00',
    end: '02:00',
  };
  const customWeek = Array.from({ length: 7 }, () => workingDay);
  const withSundayOff = [...customWeek.slice(0, 6), null];
  await waitFor(() =>
    expect(timeTrackingPatches).toEqual([
      { planningHours: customWeek },
      { planningHours: withSundayOff },
      { planningHours: [{ ...workingDay, start: '10:00' }, ...withSundayOff.slice(1)] },
      { planningHours: null },
    ]),
  );
  expect(screen.queryByRole('list', { name: 'Planning hours' })).toBeNull();
});

test('a planning day that starts when it ends is refused', async () => {
  currentTimeTrackingSettings = {
    ...currentTimeTrackingSettings,
    planningHours: Array.from({ length: 7 }, () => ({ start: '09:00', end: '17:00' })),
  };
  const user = await openSettings();

  await pickTime(user, screen.getByRole('button', { name: 'Tuesday ends, 5:00 PM' }), '09:00');

  expect(await screen.findByText('Check the hours')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Tuesday ends, 5:00 PM' })).toBeInTheDocument();
  expect(timeTrackingPatches).toEqual([]);
});

test('a check-in gap outside 5 to 240 minutes is refused and put back', async () => {
  const user = await openSettings();
  const intervalInput = screen.getByLabelText('Check in every');

  await user.clear(intervalInput);
  await user.type(intervalInput, '300{Enter}');

  expect(await screen.findByText('Check the minutes')).toBeInTheDocument();
  expect(screen.getByLabelText('Check in every')).toHaveValue(30);
  expect(timeTrackingPatches).toEqual([]);
});

test('a shorter check-in gap brings the next check-in forward', async () => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 10, 5, 17, 45) });
  backendServer.use(
    http.get('/backend/tracking/running', () =>
      HttpResponse.json([
        {
          id: 'changelog',
          kind: 'tracked',
          title: 'Write the changelog',
          categoryId: null,
          startsAt: new Date(2026, 10, 5, 17, 0).toISOString(),
          endsAt: null,
          finishedAt: null,
          lastAnsweredAt: new Date(2026, 10, 5, 17, 20).toISOString(),
          source: { kind: 'task', id: 'task-changelog', groupId: 'group-1' },
          estimateMinutes: null,
          sourceName: 'Today',
        },
      ]),
    ),
  );
  try {
    const user = userEvent.setup();
    renderWithToaster(
      <TrackingProvider>
        <SettingsPage />
      </TrackingProvider>,
    );
    await screen.findByText('shan@daibx.test');
    expect(screen.queryByRole('region', { name: 'Check-in' })).not.toBeInTheDocument();

    const intervalInput = screen.getByLabelText('Check in every');
    await user.clear(intervalInput);
    await user.type(intervalInput, '15{Enter}');

    expect(await screen.findByRole('region', { name: 'Check-in' })).toHaveTextContent(
      'Were you on “Write the changelog” since 5:20 PM?',
    );
  } finally {
    vi.useRealTimers();
  }
});

test('the calendar time zone follows the device until one is chosen', async () => {
  const user = await openSettings();

  await user.click(screen.getByRole('switch', { name: 'Use device time zone' }));
  await waitFor(() =>
    expect(timeTrackingPatches).toEqual([{ calendarTimeZone: 'America/Los_Angeles' }]),
  );

  await user.selectOptions(screen.getByLabelText('Calendar time zone'), 'Asia/Manila');
  await waitFor(() => expect(timeTrackingPatches).toHaveLength(2));
  expect(timeTrackingPatches[1]).toEqual({ calendarTimeZone: 'Asia/Manila' });

  await user.click(screen.getByRole('switch', { name: 'Use device time zone' }));
  await waitFor(() => expect(timeTrackingPatches).toHaveLength(3));
  expect(timeTrackingPatches[2]).toEqual({ calendarTimeZone: null });
  expect(screen.queryByLabelText('Calendar time zone')).not.toBeInTheDocument();
});

test('a calendar time zone the server refuses is put back', async () => {
  backendServer.use(
    http.patch('/backend/account/time-tracking', () =>
      HttpResponse.json({ title: 'Could not save' }, { status: 500 }),
    ),
  );
  const user = await openSettings();

  await user.click(screen.getByRole('switch', { name: 'Use device time zone' }));

  await waitFor(() =>
    expect(screen.getByRole('switch', { name: 'Use device time zone' })).toBeChecked(),
  );
  expect(screen.queryByLabelText('Calendar time zone')).not.toBeInTheDocument();
});

test('the settings show they are loading, then load again after a failure', async () => {
  const { answersReleased, releaseAnswers } = holdAnswers();
  backendServer.use(
    http.get(
      '/backend/account',
      async () => {
        await answersReleased;
        return serverProblem();
      },
      { once: true },
    ),
  );
  renderWithToaster(<SettingsPage />);

  expect(screen.getByRole('status')).toHaveTextContent('Loading your settings');
  expect(screen.getByRole('heading', { level: 1, name: 'Settings' })).toBeVisible();
  releaseAnswers();
  await userEvent.click(await screen.findByRole('button', { name: 'Try again' }));

  expect(await screen.findByText('shan@daibx.test')).toBeVisible();
});

test('the notifications section shows it is loading, then loads again after a failure', async () => {
  const { answersReleased, releaseAnswers } = holdAnswers();
  let isFailing = true;
  backendServer.use(
    http.get('/backend/account/notifications', async () => {
      await answersReleased;
      return isFailing ? serverProblem() : undefined;
    }),
  );
  await openSettings();
  const section = screen.getByRole('heading', { name: 'Notifications' }).closest('section');
  if (section === null) throw new Error('the notifications section is missing');

  expect(within(section).getByRole('status')).toHaveTextContent('Loading notifications');
  expect(within(section).queryByText(/No device gets notifications yet/)).toBeNull();
  releaseAnswers();
  const retryButton = await within(section).findByRole('button', { name: 'Try again' });
  isFailing = false;
  await userEvent.click(retryButton);

  expect(await within(section).findByText(/No device gets notifications yet/)).toBeVisible();
});
