import { act, cleanup, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http } from 'msw';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import serverProblem from '@/test-support/server-problem';
import {
  answerWith,
  openTaskMenu,
  openTasksPage,
  startTasksBackend,
  taskNameButton,
  taskRecord,
  taskRow,
  todayTasks,
} from '@/test-support/tasks-page';

const stableRouter = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => stableRouter }));

const { backendServer, backendState } = startTasksBackend();

const useControlledClock = () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
  });
  afterEach(() => {
    vi.useRealTimers();
  });
};
const setupUser = () => userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
const passTime = (millis: number) => act(() => vi.advanceTimersByTimeAsync(millis));

const answerTicks = () => {
  const answerTick = (isDone: boolean) => (taskId: string) => {
    const currentTasks = backendState.tasksByGroupId['group-today'] ?? [];
    backendState.tasksByGroupId['group-today'] = currentTasks.map((task) =>
      task.id === taskId || (isDone && task.parentId === taskId) ? { ...task, isDone } : task,
    );
    return answerWith(backendState.tasksByGroupId['group-today']);
  };
  backendServer.use(
    http.post('/backend/tasks/:taskId/complete', ({ params }) =>
      answerTick(true)(String(params.taskId)),
    ),
    http.post('/backend/tasks/:taskId/reopen', ({ params }) =>
      answerTick(false)(String(params.taskId)),
    ),
  );
};

describe('a row’s details', () => {
  test('come in order: due date, plan window, priority, column', async () => {
    backendState.tasksByGroupId['group-today'] = [
      taskRecord('task-plan', 'Plan the backend', null, 0, {
        due: { date: '2020-01-06', time: '18:00' },
        planBetween: { start: '13:00', end: '17:00' },
        priority: 'high',
        card: {
          id: 'card-plan',
          title: 'Plan the week',
          boardId: 'board-personal',
          boardName: 'Personal',
          listId: 'list-monday',
          listName: 'Monday',
          isArchived: false,
        },
      }),
    ];
    await openTasksPage();

    const rowDetails = taskRow('Plan the backend').querySelector('[data-row-details]');
    expect(rowDetails).toHaveTextContent(
      /^Due Overdue · .*6:00 PM.*Plan between 1:00 – 5:00 PM.*High priority.*Monday$/,
    );
  });

  test('a low priority shows, and a done task is never overdue', async () => {
    backendState.tasksByGroupId['group-today'] = [
      taskRecord('task-plan', 'Plan the backend', null, 0, {
        due: { date: '2020-01-06', time: null },
        priority: 'low',
        isDone: true,
      }),
    ];
    await openTasksPage();

    const planRow = taskRow('Plan the backend');
    expect(within(planRow).getByText(/Low/)).toBeInTheDocument();
    expect(within(planRow).queryByText(/Overdue/)).toBeNull();
  });

  test('a row with none has no second line, and shows its count and estimate', async () => {
    await openTasksPage();

    expect(taskRow('Plan the backend').querySelector('[data-row-details]')).toBeNull();
    expect(within(taskRow('Plan the backend')).getByText('0/1')).toBeInTheDocument();
    expect(within(taskRow('Create the Supabase project')).getByText('20m')).toBeInTheDocument();
  });
});

describe('ticking in Open', () => {
  useControlledClock();

  beforeEach(() => {
    window.localStorage.setItem('daibx:task-view', 'open');
    answerTicks();
  });

  test('keeps the task struck through for 5 seconds, then it leaves', async () => {
    const user = await openTasksPage(setupUser());

    await user.click(screen.getByRole('checkbox', { name: 'Mark Plan the backend as done' }));
    await passTime(4_000);
    expect(screen.getByText('Plan the backend')).toHaveClass('line-through');
    expect(screen.getByText('Create the Supabase project')).toHaveClass('line-through');
    await passTime(1_500);

    expect(screen.queryByText('Plan the backend')).toBeNull();
    expect(screen.getByText('Review the check-in flow')).toBeInTheDocument();
  });

  test('ticking again inside 5 seconds undoes it for good', async () => {
    const user = await openTasksPage(setupUser());
    const reviewTick = screen.getByRole('checkbox', {
      name: 'Mark Review the check-in flow as done',
    });

    await user.click(reviewTick);
    await passTime(1_000);
    await user.click(reviewTick);
    await passTime(6_000);

    expect(reviewTick).not.toBeChecked();
  });

  test('with everything done it says so, and shows the done tasks on request', async () => {
    backendState.tasksByGroupId['group-today'] = [
      taskRecord('task-plan', 'Plan the backend', null, 0),
    ];
    const user = await openTasksPage(setupUser());
    await user.click(screen.getByRole('checkbox', { name: 'Mark Plan the backend as done' }));
    await passTime(5_500);

    expect(screen.getByText('Everything here is done')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Show the done task' }));

    expect(screen.getByText('Plan the backend')).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'All' })).toBeChecked();
  });
});

describe('deleting a task', () => {
  useControlledClock();

  let deletedIds: string[] = [];

  beforeEach(() => {
    deletedIds = [];
    backendServer.use(
      http.delete('/backend/tasks/:taskId', ({ params }) => {
        deletedIds.push(String(params.taskId));
        backendState.tasksByGroupId['group-today'] = todayTasks.filter(
          (task) => task.id === 'task-review',
        );
        return answerWith(backendState.tasksByGroupId['group-today']);
      }),
    );
  });

  afterEach(async () => {
    cleanup();
    await vi.advanceTimersByTimeAsync(100);
  });

  const deletePlan = async () => {
    const user = await openTasksPage(setupUser());
    const taskMenu = await openTaskMenu(user, 'Plan the backend');
    await user.click(within(taskMenu).getByRole('menuitem', { name: 'Delete', hidden: true }));
    return user;
  };

  test('takes it out at once, counts its subtasks and sends it after 6 seconds', async () => {
    await deletePlan();

    expect(screen.queryByText('Plan the backend')).toBeNull();
    expect(screen.queryByText('Create the Supabase project')).toBeNull();
    expect(
      await screen.findByText('Deleted “Plan the backend” and its subtask'),
    ).toBeInTheDocument();
    await passTime(4_500);
    expect(deletedIds).toEqual([]);
    await passTime(2_000);

    await waitFor(() => expect(deletedIds).toEqual(['task-plan']));
  });

  test('Undo brings it back and sends nothing', async () => {
    const user = await deletePlan();

    await user.click(await screen.findByRole('button', { name: 'Undo' }));

    expect(screen.getByText('Plan the backend')).toBeInTheDocument();
    expect(screen.getByText('Create the Supabase project')).toBeInTheDocument();
    await passTime(7_000);
    expect(deletedIds).toEqual([]);
  });

  test('another change made meanwhile doesn’t bring it back', async () => {
    answerTicks();
    const user = await deletePlan();

    await user.click(
      screen.getByRole('checkbox', { name: 'Mark Review the check-in flow as done' }),
    );
    await passTime(500);

    expect(screen.getByText('0 open · 1 done')).toBeInTheDocument();
    expect(screen.queryByText('Plan the backend')).toBeNull();
  });

  test('opening another group sends it right away', async () => {
    const user = await deletePlan();

    await user.click(screen.getByRole('button', { name: /^DaiBX/ }));

    await waitFor(() => expect(deletedIds).toEqual(['task-plan']));
  });

  test('closing the page sends it with a request that outlives the page', async () => {
    await deletePlan();
    const fetchSpy = vi.spyOn(globalThis, 'fetch');

    window.dispatchEvent(new Event('pagehide'));

    await waitFor(() => expect(deletedIds).toEqual(['task-plan']));
    expect(fetchSpy.mock.lastCall?.[1]).toMatchObject({ method: 'DELETE', keepalive: true });
    fetchSpy.mockRestore();
  });

  test('a failed delete returns the task and says why', async () => {
    backendServer.use(http.delete('/backend/tasks/task-plan', serverProblem));
    await deletePlan();
    await passTime(6_500);

    expect(await screen.findByText('Something broke on our side')).toBeInTheDocument();
    expect(screen.getByText('Plan the backend')).toBeInTheDocument();
  });
});

describe('the keyboard in the list', () => {
  test('↑ and ↓ move between names, ← and → close and open, Enter opens the details', async () => {
    const user = await openTasksPage();
    taskNameButton('Plan the backend').focus();

    await user.keyboard('{ArrowDown}');
    expect(taskNameButton('Create the Supabase project')).toHaveFocus();
    await user.keyboard('{ArrowUp}{ArrowLeft}');
    expect(screen.queryByText('Create the Supabase project')).toBeNull();
    await user.keyboard('{ArrowDown}');
    expect(taskNameButton('Review the check-in flow')).toHaveFocus();
    await user.keyboard('{ArrowUp}{ArrowRight}');
    expect(screen.getByText('Create the Supabase project')).toBeInTheDocument();
    await user.keyboard('{Enter}');

    expect(screen.getByRole('dialog', { name: 'Details of Plan the backend' })).toBeInTheDocument();
  });
});
