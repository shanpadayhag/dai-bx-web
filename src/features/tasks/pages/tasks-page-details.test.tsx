import { screen, waitFor, within } from '@testing-library/react';
import type userEvent from '@testing-library/user-event';
import { http } from 'msw';
import { describe, expect, test, vi } from 'vitest';
import { pickDate, pickTime } from '@/test-support/pick-values';
import serverProblem from '@/test-support/server-problem';
import {
  answerWith,
  openDetails,
  openTasksPage,
  startTasksBackend,
  taskNameButton,
  taskRecord,
  taskRow,
} from '@/test-support/tasks-page';
import type TaskRecord from '@/features/tasks/entities/task-record';

const stableRouter = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => stableRouter }));

const { backendServer, backendState } = startTasksBackend();

const REVIEW_NAME = 'Review the check-in flow';

const changeTask = (taskId: string, taskChanges: Partial<TaskRecord>) => {
  backendState.tasksByGroupId['group-today'] = (
    backendState.tasksByGroupId['group-today'] ?? []
  ).map((task) => (task.id === taskId ? { ...task, ...taskChanges } : task));
};

const itemAction = (actionLabel: string) =>
  within(screen.getByLabelText('Item actions')).getByRole('menuitem', {
    name: actionLabel,
    hidden: true,
  });

const captureUpdates = () => {
  const sentBodies: Record<string, unknown>[] = [];
  backendServer.use(
    http.patch('/backend/tasks/:taskId', async ({ params, request }) => {
      const sentBody = (await request.json()) as Record<string, unknown>;
      sentBodies.push(sentBody);
      const taskChanges = { ...sentBody };
      delete taskChanges.renameEvents;
      changeTask(String(params.taskId), taskChanges);
      return answerWith(backendState.tasksByGroupId['group-today'] ?? []);
    }),
  );
  return sentBodies;
};

const retypeName = async (user: ReturnType<typeof userEvent.setup>, nextName: string) => {
  const nameField = screen.getByRole('textbox', { name: 'Name' });
  await user.clear(nameField);
  await user.type(nameField, nextName);
};

test('each field saves by itself and sends only itself', async () => {
  const sentBodies = captureUpdates();
  const user = await openTasksPage();
  const detailsPanel = await openDetails(user, REVIEW_NAME);

  await user.type(within(detailsPanel).getByLabelText('Estimate'), '1h 30m{Enter}');
  await waitFor(() => expect(sentBodies).toHaveLength(1));
  await user.click(within(detailsPanel).getByRole('radio', { name: 'High' }));
  await waitFor(() => expect(sentBodies).toHaveLength(2));
  await pickDate(user, within(detailsPanel).getByLabelText(/^Due date, /), '2030-01-08');
  await waitFor(() => expect(sentBodies).toHaveLength(3));
  await pickTime(user, within(detailsPanel).getByLabelText(/^Due time, /), '17:00');
  await waitFor(() => expect(sentBodies).toHaveLength(4));

  expect(sentBodies).toEqual([
    { estimateMinutes: 90 },
    { priority: 'high' },
    { due: { date: '2030-01-08', time: null } },
    { due: { date: '2030-01-08', time: '17:00' } },
  ]);
  const reviewRow = taskRow(REVIEW_NAME);
  expect(within(reviewRow).getByText('1h 30m')).toBeInTheDocument();
  expect(within(reviewRow).getByText(/High/)).toBeInTheDocument();
  expect(within(reviewRow).getByText(/5:00 PM/)).toBeInTheDocument();
});

test('a new name saves on leaving the field', async () => {
  const sentBodies = captureUpdates();
  const user = await openTasksPage();
  await openDetails(user, REVIEW_NAME);

  await retypeName(user, 'Review it');
  await user.tab();

  expect(await screen.findByRole('button', { name: 'Review it' })).toBeInTheDocument();
  expect(sentBodies).toEqual([{ name: 'Review it', renameEvents: false }]);
});

test('an empty name goes back to the old one and sends nothing', async () => {
  const sentBodies = captureUpdates();
  const user = await openTasksPage();
  await openDetails(user, REVIEW_NAME);

  const nameField = screen.getByRole('textbox', { name: 'Name' });
  await user.clear(nameField);
  await user.keyboard('{Enter}');

  expect(nameField).toHaveValue(REVIEW_NAME);
  expect(sentBodies).toEqual([]);
});

test('Esc drops what is being typed, closes and goes back to the task', async () => {
  const sentBodies = captureUpdates();
  const user = await openTasksPage();
  await openDetails(user, REVIEW_NAME);

  await retypeName(user, 'Something else');
  await user.keyboard('{Escape}');

  await waitFor(() => expect(screen.queryByRole('dialog', { name: /^Details of/ })).toBeNull());
  expect(taskNameButton(REVIEW_NAME)).toHaveFocus();
  expect(sentBodies).toEqual([]);
});

test('a failed save returns the old value and says why in the panel', async () => {
  backendServer.use(http.patch('/backend/tasks/task-review', serverProblem));
  const user = await openTasksPage();
  const detailsPanel = await openDetails(user, REVIEW_NAME);

  await user.click(within(detailsPanel).getByRole('radio', { name: 'High' }));

  const saveAlert = await within(detailsPanel).findByRole('alert');
  expect(within(saveAlert).getByText('Something broke on our side')).toBeInTheDocument();
  expect(within(detailsPanel).getByRole('radio', { name: 'Normal' })).toBeChecked();
});

test('an estimate it cannot read is refused before anything is sent', async () => {
  const sentBodies = captureUpdates();
  const user = await openTasksPage();
  const detailsPanel = await openDetails(user, REVIEW_NAME);

  await user.type(within(detailsPanel).getByLabelText('Estimate'), 'soon{Enter}');

  expect(await within(detailsPanel).findByText('Check the estimate')).toBeInTheDocument();
  expect(within(detailsPanel).getByLabelText('Estimate')).toHaveValue('');
  expect(sentBodies).toEqual([]);
});

test('a plan window saves once both ends are set, and clearing one clears both', async () => {
  const sentBodies = captureUpdates();
  const user = await openTasksPage();
  const detailsPanel = await openDetails(user, REVIEW_NAME);

  await pickTime(user, within(detailsPanel).getByLabelText(/^Plan between start, /), '22:00');
  expect(sentBodies).toEqual([]);
  await pickTime(user, within(detailsPanel).getByLabelText(/^Plan between end, /), '02:00');
  await waitFor(() =>
    expect(sentBodies).toEqual([{ planBetween: { start: '22:00', end: '02:00' } }]),
  );
  expect(within(taskRow(REVIEW_NAME)).getByText('10:00 PM – 2:00 AM')).toBeInTheDocument();

  await user.click(
    within(detailsPanel).getByRole('button', { name: /^Clear plan between start/i }),
  );
  await waitFor(() => expect(sentBodies[1]).toEqual({ planBetween: null }));
  expect(within(detailsPanel).getByLabelText('Plan between end, End')).toBeInTheDocument();
});

test('a due time waits for a date, and clearing the date clears both', async () => {
  changeTask('task-review', { due: { date: '2030-01-08', time: '17:00' } });
  const sentBodies = captureUpdates();
  const user = await openTasksPage();
  const detailsPanel = await openDetails(user, REVIEW_NAME);

  await user.click(within(detailsPanel).getByRole('button', { name: /^Clear due date/i }));

  await waitFor(() => expect(sentBodies).toEqual([{ due: null }]));
  expect(within(detailsPanel).getByLabelText(/^Due time, /)).toBeDisabled();
});

test('a subtask shows no priority, due date, window or Start', async () => {
  const user = await openTasksPage();
  const detailsPanel = await openDetails(user, 'Create the Supabase project');

  expect(within(detailsPanel).getByLabelText('Estimate')).toHaveValue('20m');
  expect(within(detailsPanel).queryByRole('radiogroup', { name: 'Priority' })).toBeNull();
  expect(within(detailsPanel).queryByText('Due')).toBeNull();
  expect(within(detailsPanel).queryByText('Plan between')).toBeNull();
  expect(within(detailsPanel).queryByRole('button', { name: /^Start/ })).toBeNull();
});

test('pressing another task swaps the panel to it', async () => {
  const user = await openTasksPage();
  await openDetails(user, REVIEW_NAME);

  await user.click(taskNameButton('Plan the backend'));

  expect(screen.getByRole('dialog', { name: 'Details of Plan the backend' })).toBeInTheDocument();
  expect(screen.queryByRole('dialog', { name: `Details of ${REVIEW_NAME}` })).toBeNull();
  expect(screen.getByText('0 of 1 done')).toBeInTheDocument();
});

test('ticking a task in the list keeps the panel open, and pressing outside closes it', async () => {
  backendServer.use(
    http.post('/backend/tasks/task-supabase/complete', () => {
      changeTask('task-supabase', { isDone: true });
      return answerWith(backendState.tasksByGroupId['group-today'] ?? []);
    }),
  );
  const user = await openTasksPage();
  await openDetails(user, REVIEW_NAME);

  await user.click(
    screen.getByRole('checkbox', { name: 'Mark Create the Supabase project as done' }),
  );
  expect(screen.getByRole('dialog', { name: `Details of ${REVIEW_NAME}` })).toBeInTheDocument();
  await user.click(screen.getByRole('heading', { level: 1 }));

  expect(screen.queryByRole('dialog', { name: /^Details of/ })).toBeNull();
});

test('the panel links the card, adds steps and moves the task', async () => {
  changeTask('task-review', {
    card: {
      id: 'card-plan',
      title: 'Plan the week',
      boardId: 'board-personal',
      boardName: 'Personal',
      listId: 'list-monday',
      listName: 'Monday',
      isArchived: false,
    },
  });
  let movedTo: unknown = null;
  backendServer.use(
    http.get('/backend/cards/card-plan', serverProblem),
    http.get('/backend/boards/board-personal', serverProblem),
    http.get('/backend/categories', () => Response.json([])),
    http.post('/backend/task-groups/group-today/tasks', () => {
      backendState.tasksByGroupId['group-today']?.push(
        taskRecord('task-aloud', 'Read it aloud', 'task-review', 0),
      );
      return answerWith(backendState.tasksByGroupId['group-today'] ?? []);
    }),
    http.post('/backend/tasks/task-review/move', async ({ request }) => {
      movedTo = await request.json();
      changeTask('task-review', { position: 0 });
      changeTask('task-plan', { position: 1 });
      return Response.json({
        ...(await answerWith(backendState.tasksByGroupId['group-today'] ?? []).json()),
        affectedGroups: [],
      });
    }),
  );
  const user = await openTasksPage();
  const detailsPanel = await openDetails(user, REVIEW_NAME);

  expect(within(detailsPanel).getByRole('link', { name: 'Personal · Monday' })).toHaveAttribute(
    'href',
    '/board?board=board-personal&card=card-plan',
  );
  expect(itemAction('Move down')).toBeDisabled();
  await user.click(itemAction('Move up'));
  await waitFor(() =>
    expect(movedTo).toEqual({ groupId: 'group-today', parentId: null, position: 0 }),
  );
  await user.click(itemAction('Move to…'));
  expect(
    screen.getByRole('dialog', { name: `Move ${REVIEW_NAME}`, hidden: true }).style.display,
  ).toBe('block');
  await user.type(
    within(detailsPanel).getByRole('textbox', { name: 'New step' }),
    'Read it aloud{Enter}',
  );

  expect(
    await within(detailsPanel).findByRole('checkbox', { name: 'Mark Read it aloud as done' }),
  ).toBeInTheDocument();
  expect(within(taskRow('Read it aloud')).getByText('Read it aloud')).toBeInTheDocument();
});

describe('renaming a task with tracked time asks about its calendar events', () => {
  const openRenameDialog = async () => {
    changeTask('task-review', { trackedEventCount: 2 });
    const sentBodies = captureUpdates();
    const user = await openTasksPage();
    await openDetails(user, REVIEW_NAME);
    await retypeName(user, 'Review it');
    await user.keyboard('{Enter}');
    const renameDialog = await screen.findByRole('dialog', {
      name: 'Rename 2 calendar events too?',
    });
    return { user, renameDialog, sentBodies };
  };

  test.each([
    ['Rename all', true],
    ['Keep old names', false],
  ])('%s', async (answerLabel, renameEvents) => {
    const { user, renameDialog, sentBodies } = await openRenameDialog();
    expect(within(renameDialog).getByText(`“${REVIEW_NAME}”`)).toBeInTheDocument();
    expect(within(renameDialog).getByRole('button', { name: 'Rename all' })).toHaveFocus();

    await user.click(within(renameDialog).getByRole('button', { name: answerLabel }));

    expect(await screen.findByRole('button', { name: 'Review it' })).toBeInTheDocument();
    expect(sentBodies).toEqual([{ name: 'Review it', renameEvents }]);
  });

  test('Esc leaves the name as it was', async () => {
    const { user, sentBodies } = await openRenameDialog();

    await user.keyboard('{Escape}');

    expect(taskNameButton(REVIEW_NAME)).toBeInTheDocument();
    expect(sentBodies).toEqual([]);
  });

  test('leaving the name by pressing elsewhere still asks', async () => {
    changeTask('task-review', { trackedEventCount: 2 });
    captureUpdates();
    const user = await openTasksPage();
    await openDetails(user, REVIEW_NAME);
    await retypeName(user, 'Review it');

    await user.click(screen.getByLabelText('Estimate'));

    const renameDialog = screen.getByRole('dialog', {
      name: 'Rename 2 calendar events too?',
      hidden: true,
    });
    await waitFor(() => expect(renameDialog.style.display).toBe('block'));
  });
});
