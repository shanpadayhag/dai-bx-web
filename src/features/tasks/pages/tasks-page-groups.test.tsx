import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { ALWAYS_DUE_TIMETABLE } from '@/features/tasks/entities/group-schedule';
import type TaskGroup from '@/features/tasks/entities/task-group';
import TasksPage from '@/features/tasks/pages/tasks-page';
import holdAnswers from '@/test-support/hold-answers';
import renderWithToaster from '@/test-support/render-with-toaster';
import serverProblem from '@/test-support/server-problem';
import {
  daibxGroup,
  openTasksPage,
  showAtWidth,
  startTasksBackend,
  taskGroup,
  taskRecord,
  todayGroup,
} from '@/test-support/tasks-page';

const stableRouter = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => stableRouter }));

const { backendServer, backendState } = startTasksBackend();

const notDueGroup = (): TaskGroup => ({
  ...daibxGroup,
  timetable: {
    ...ALWAYS_DUE_TIMETABLE,
    dueNow: false,
    nextShowsAt: new Date(Date.now() + 86_400_000).toISOString(),
  },
});

const groupList = () => screen.getByRole('navigation', { name: 'Task groups' });
const reopenPage = async () => {
  document.body.replaceChildren();
  return openTasksPage();
};

describe('the group list', () => {
  test('Not due now starts closed with its count, and opens with its notes', async () => {
    backendState.groups = [structuredClone(todayGroup), notDueGroup()];
    const user = await openTasksPage();
    const notDueToggle = within(groupList()).getByRole('button', { name: /^Not due now/ });

    expect(notDueToggle).toHaveAttribute('aria-expanded', 'false');
    expect(within(notDueToggle).getByText('1')).toBeInTheDocument();
    expect(within(groupList()).queryByRole('button', { name: /^DaiBX/ })).toBeNull();
    await user.click(notDueToggle);

    const daibxButton = within(groupList()).getByRole('button', { name: /^DaiBX/ });
    expect(within(daibxButton).getByText(/^Next: /)).toBeInTheDocument();
    expect(window.localStorage.getItem('daibx:not-due-open')).toBe('true');
  });

  test('sections with nothing in them are absent', async () => {
    await openTasksPage();

    expect(within(groupList()).queryByRole('button', { name: /^Not due now/ })).toBeNull();
    expect(within(groupList()).queryByRole('button', { name: /^Hidden/ })).toBeNull();
  });

  test('an empty Due now says so, and the page offers the other groups', async () => {
    backendState.groups = [notDueGroup()];
    renderWithToaster(<TasksPage />);

    expect(await screen.findByText('No group is due now.')).toBeInTheDocument();
    expect(screen.getByText('Nothing due now')).toBeInTheDocument();
  });

  test('collapsing the list makes the title the switcher, and both choices are kept', async () => {
    backendState.groups = [structuredClone(todayGroup), notDueGroup()];
    window.localStorage.setItem('daibx:not-due-open', 'true');
    const user = await openTasksPage();
    expect(within(groupList()).getByRole('button', { name: /^DaiBX/ })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Collapse the group list' }));

    expect(screen.queryByRole('navigation', { name: 'Task groups' })).toBeNull();
    const userAgain = await reopenPage();
    expect(screen.queryByRole('navigation', { name: 'Task groups' })).toBeNull();
    await userAgain.click(screen.getByRole('button', { name: 'Today' }));
    await userAgain.click(screen.getByRole('button', { name: 'Keep the group list open' }));
    expect(window.localStorage.getItem('daibx:group-list-collapsed')).toBe('false');
  });

  test('at phone width the title opens the list, and choosing a group closes it', async () => {
    showAtWidth(false);
    const user = await openTasksPage();
    expect(screen.queryByRole('navigation', { name: 'Task groups' })).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Today' }));
    const switcherPanel = screen.getByRole('dialog', { name: 'Choose a group' });
    expect(within(switcherPanel).getByRole('button', { name: 'New group' })).toBeInTheDocument();
    await user.click(within(switcherPanel).getByRole('button', { name: /^DaiBX/ }));

    expect(await screen.findByText('Ship the frontend')).toBeInTheDocument();
    expect(screen.queryByRole('dialog', { name: 'Choose a group' })).toBeNull();
    expect(screen.getByRole('button', { name: 'DaiBX' })).toHaveFocus();
  });
});

describe('hiding a group', () => {
  let sentRequests: string[] = [];

  beforeEach(() => {
    sentRequests = [];
    backendServer.use(
      http.post('/backend/task-groups/:taskGroupId/:action', ({ params }) => {
        const { taskGroupId, action } = params;
        sentRequests.push(`${String(action)} ${String(taskGroupId)}`);
        backendState.groups = backendState.groups.map((group) =>
          group.id === taskGroupId ? { ...group, hidden: action === 'hide' } : group,
        );
        return HttpResponse.json(backendState.groups.find((group) => group.id === taskGroupId));
      }),
    );
  });

  const hideGroup = async (user: ReturnType<typeof userEvent.setup>, groupName: string) => {
    await user.click(screen.getByRole('button', { name: `Actions for ${groupName}` }));
    await user.click(screen.getByRole('menuitem', { name: 'Hide group', hidden: true }));
  };

  test('takes two presses, and Show again brings it back', async () => {
    const user = await openTasksPage();

    await hideGroup(user, 'DaiBX');

    expect(await screen.findByText('“DaiBX” is hidden')).toBeInTheDocument();
    expect(within(groupList()).queryByRole('button', { name: /^DaiBX/ })).toBeNull();
    await user.click(within(groupList()).getByRole('button', { name: /^Hidden/ }));
    await user.click(screen.getByRole('button', { name: 'Show DaiBX again' }));

    expect(within(groupList()).getByRole('button', { name: /^DaiBX/ })).toBeInTheDocument();
    await waitFor(() => expect(sentRequests).toEqual(['hide group-daibx', 'show group-daibx']));
  });

  test('hiding the open group moves to the first due one, and Undo comes back to it', async () => {
    const user = await openTasksPage();

    await hideGroup(user, 'Today');
    expect(await screen.findByText('Ship the frontend')).toBeInTheDocument();
    await user.click(await screen.findByRole('button', { name: 'Undo' }));

    expect(await screen.findByText('Plan the backend')).toBeInTheDocument();
    await waitFor(() => expect(sentRequests).toEqual(['hide group-today', 'show group-today']));
  });

  test('hiding the last due group says nothing is due', async () => {
    backendState.groups = [structuredClone(todayGroup)];
    const user = await openTasksPage();

    await user.click(screen.getByRole('button', { name: 'Group actions' }));
    await user.click(screen.getByRole('menuitem', { name: 'Hide group', hidden: true }));

    expect(await screen.findByText('Nothing due now')).toBeInTheDocument();
  });

  test('a failed hide puts the group back and says why', async () => {
    backendServer.use(http.post('/backend/task-groups/group-daibx/hide', serverProblem));
    const user = await openTasksPage();

    await hideGroup(user, 'DaiBX');

    expect(await screen.findByText('Something broke on our side')).toBeInTheDocument();
    expect(within(groupList()).getByRole('button', { name: /^DaiBX/ })).toBeInTheDocument();
  });

  test('a hidden group opened from an address says so and stays hidden', async () => {
    backendState.groups = [structuredClone(todayGroup), { ...daibxGroup, hidden: true }];
    window.history.replaceState(null, '', '/tasks?group=group-daibx');
    const user = userEvent.setup();
    renderWithToaster(<TasksPage />);
    await screen.findByText('Ship the frontend');

    expect(sentRequests).toEqual([]);
    await user.click(screen.getByRole('button', { name: 'Show again' }));

    expect(screen.queryByRole('button', { name: 'Show again' })).toBeNull();
    await waitFor(() => expect(sentRequests).toEqual(['show group-daibx']));
  });

  test('Move to… leaves hidden groups out', async () => {
    backendState.groups = [
      structuredClone(todayGroup),
      structuredClone(daibxGroup),
      taskGroup('group-old', 'Old things', 0, { hidden: true }),
    ];
    const user = await openTasksPage();
    await user.click(screen.getByRole('button', { name: 'More actions for Plan the backend' }));
    await user.click(screen.getByRole('menuitem', { name: 'Move to…', hidden: true }));
    const moveDialog = screen.getByRole('dialog', { name: 'Move Plan the backend', hidden: true });

    expect(within(moveDialog).getByText('DaiBX')).toBeInTheDocument();
    expect(within(moveDialog).queryByText('Old things')).toBeNull();
  });
});

describe('while it loads', () => {
  test('the page shows its skeleton and no empty message, then the tasks', async () => {
    const heldAnswers = holdAnswers();
    backendServer.use(http.get('/backend/task-groups', () => heldAnswers.answersReleased));
    renderWithToaster(<TasksPage />);

    expect(screen.getByRole('status')).toHaveTextContent('Loading your tasks');
    expect(screen.queryByText('No groups yet')).toBeNull();
    heldAnswers.releaseAnswers();

    expect(await screen.findByText('Plan the backend')).toBeInTheDocument();
    expect(screen.queryByText('Loading your tasks')).toBeNull();
  });

  test('a failed page load offers Try again', async () => {
    backendServer.use(http.get('/backend/task-groups', serverProblem, { once: true }));
    const user = userEvent.setup();
    renderWithToaster(<TasksPage />);

    const pageAlert = await screen.findByRole('alert');
    await user.click(within(pageAlert).getByRole('button', { name: 'Try again' }));

    expect(await screen.findByText('Plan the backend')).toBeInTheDocument();
  });

  test('opening another group keeps the page and shows placeholder rows only', async () => {
    const user = await openTasksPage();
    const heldAnswers = holdAnswers();
    backendServer.use(
      http.get('/backend/task-groups/group-daibx/tasks', () => heldAnswers.answersReleased),
    );

    await user.click(within(groupList()).getByRole('button', { name: /^DaiBX/ }));

    expect(screen.getByRole('textbox', { name: 'Add a task to DaiBX' })).toBeInTheDocument();
    expect(screen.getByText('Loading tasks')).toBeInTheDocument();
    expect(screen.queryByText(/has no tasks yet/)).toBeNull();
    heldAnswers.releaseAnswers();
    expect(await screen.findByText('Ship the frontend')).toBeInTheDocument();
  });

  test('a group that fails to load says so in its place, and Try again loads it', async () => {
    const user = await openTasksPage();
    backendServer.use(
      http.get('/backend/task-groups/group-daibx/tasks', serverProblem, { once: true }),
    );

    await user.click(within(groupList()).getByRole('button', { name: /^DaiBX/ }));
    const groupAlert = await screen.findByRole('alert');
    await user.click(within(groupAlert).getByRole('button', { name: 'Try again' }));

    expect(await screen.findByText('Ship the frontend')).toBeInTheDocument();
  });

  test('a slow answer for a group left behind is ignored', async () => {
    const user = await openTasksPage();
    const heldAnswers = holdAnswers();
    backendServer.use(
      http.get('/backend/task-groups/group-daibx/tasks', () => heldAnswers.answersReleased),
    );

    await user.click(within(groupList()).getByRole('button', { name: /^DaiBX/ }));
    await user.click(within(groupList()).getByRole('button', { name: /^Today/ }));
    await screen.findByText('Plan the backend');
    heldAnswers.releaseAnswers();
    await new Promise((resolve) => setTimeout(resolve, 50));

    expect(screen.getByText('Plan the backend')).toBeInTheDocument();
    expect(screen.queryByText('Ship the frontend')).toBeNull();
  });

  test('a task added while its group loads is there when it lands', async () => {
    const user = await openTasksPage();
    const heldAnswers = holdAnswers();
    backendServer.use(
      http.get('/backend/task-groups/group-daibx/tasks', () => heldAnswers.answersReleased),
      http.post('/backend/task-groups/group-daibx/tasks', () =>
        HttpResponse.json({
          group: { id: 'group-daibx', name: 'DaiBX' },
          tasks: [
            taskRecord('task-ship', 'Ship the frontend', null, 0),
            taskRecord('task-new', 'Write the notes', null, 1),
          ],
          openCount: 2,
          doneCount: 0,
        }),
      ),
    );
    await user.click(within(groupList()).getByRole('button', { name: /^DaiBX/ }));
    await user.type(
      screen.getByRole('textbox', { name: 'Add a task to DaiBX' }),
      'Write the notes{Enter}',
    );
    expect(await screen.findByText('Write the notes')).toBeInTheDocument();
    heldAnswers.releaseAnswers();
    await new Promise((resolve) => setTimeout(resolve, 50));

    expect(screen.getByText('Write the notes')).toBeInTheDocument();
  });
});
