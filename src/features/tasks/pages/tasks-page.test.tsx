import { pickTime } from '@/test-support/pick-values';
import { createEvent, fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { ALWAYS_DUE_TIMETABLE } from '@/features/tasks/entities/group-schedule';
import type TaskGroup from '@/features/tasks/entities/task-group';
import type TaskRecord from '@/features/tasks/entities/task-record';
import TasksPage from '@/features/tasks/pages/tasks-page';
import TrackingPill from '@/features/tracking/components/tracking-pill';
import TrackingProvider from '@/features/tracking/components/tracking-provider';
import type RunningItemRecord from '@/features/tracking/entities/running-item-record';
import serverProblem from '@/test-support/server-problem';
import renderWithToaster from '@/test-support/render-with-toaster';
import {
  answerWith,
  daibxGroup,
  groupTasksOf,
  openTaskMenu,
  openTasksPage,
  startTasksBackend,
  taskGroup,
  taskRecord,
  taskRow,
  todayGroup,
  todayTasks,
} from '@/test-support/tasks-page';

const routerReplace = vi.hoisted(() => vi.fn());
const stableRouter = vi.hoisted(() => ({ push: vi.fn(), replace: routerReplace }));
vi.mock('next/navigation', () => ({ useRouter: () => stableRouter }));

const { backendServer, backendState } = startTasksBackend();

afterEach(() => {
  routerReplace.mockReset();
});

test('opens the newest group and nests its tasks', async () => {
  await openTasksPage();

  expect(screen.getByRole('heading', { level: 1, name: 'Today' })).toBeInTheDocument();
  expect(screen.getByText('3 open · 0 done · about 20m left')).toBeInTheDocument();
  const parentItem = screen.getByText('Plan the backend').closest('li');
  expect(
    within(parentItem as HTMLElement).getByText('Create the Supabase project'),
  ).toBeInTheDocument();
  expect(within(taskRow('Create the Supabase project')).getByText('20m')).toBeInTheDocument();
});

test('a task on the board shows its column and links to it', async () => {
  backendState.tasksByGroupId['group-today'] = [
    taskRecord('task-plan', 'Plan the backend', null, 0, {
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

  const cardLink = within(taskRow('Plan the backend')).getByRole('link', {
    name: 'On the board: Monday',
  });
  expect(cardLink).toHaveAttribute('href', '/board?board=board-personal&card=card-plan');
});

test('opens the group named in the address, and remembers it', async () => {
  window.history.replaceState(null, '', '/tasks?group=group-daibx');
  renderWithToaster(<TasksPage />);

  expect(await screen.findByText('Ship the frontend')).toBeInTheDocument();
  expect(window.localStorage.getItem('daibx:last-task-group-id')).toBe('group-daibx');
});

test('a task named in the address is shown highlighted, then the address drops it', async () => {
  window.history.replaceState(null, '', '/tasks?group=group-today&task=task-supabase');
  renderWithToaster(<TasksPage />);

  const subtaskText = await screen.findByText('Create the Supabase project');
  await waitFor(() =>
    expect(subtaskText.closest('[id^="task-row-"]')).toHaveAttribute('aria-current', 'true'),
  );
  expect(routerReplace).toHaveBeenCalledWith('/tasks?group=group-today', { scroll: false });
  await waitFor(
    () => expect(subtaskText.closest('[id^="task-row-"]')).not.toHaveAttribute('aria-current'),
    { timeout: 3000 },
  );
});

test('a done task named in the address shows even when the Open view is remembered', async () => {
  window.localStorage.setItem('daibx:task-view', 'open');
  backendState.tasksByGroupId['group-today'] = todayTasks.map((task) =>
    task.id === 'task-review' ? { ...task, isDone: true } : task,
  );
  window.history.replaceState(null, '', '/tasks?group=group-today&task=task-review');
  renderWithToaster(<TasksPage />);

  expect(await screen.findByText('Review the check-in flow')).toBeInTheDocument();
  expect(screen.getByRole('radio', { name: 'All' })).toBeChecked();
});

test('a task named in the address that is gone says so', async () => {
  window.history.replaceState(null, '', '/tasks?group=group-today&task=task-gone');
  renderWithToaster(<TasksPage />);

  expect(await screen.findByText('That task isn’t here any more')).toBeInTheDocument();
  expect(screen.getByText('Plan the backend')).toBeInTheDocument();
});

test('choosing a group in the list opens it and puts it in the address', async () => {
  const user = await openTasksPage();

  await user.click(screen.getByRole('button', { name: /^DaiBX/ }));

  expect(await screen.findByText('Ship the frontend')).toBeInTheDocument();
  expect(routerReplace).toHaveBeenCalledWith('/tasks?group=group-daibx', { scroll: false });
});

test('ticking a parent shows the cascade the server answers with', async () => {
  backendServer.use(
    http.post('/backend/tasks/task-plan/complete', () =>
      answerWith(
        todayTasks.map((task) => (task.id === 'task-review' ? task : { ...task, isDone: true })),
      ),
    ),
  );
  const user = await openTasksPage();

  await user.click(screen.getByRole('checkbox', { name: 'Mark Plan the backend as done' }));

  await waitFor(() =>
    expect(
      screen.getByRole('checkbox', { name: 'Mark Create the Supabase project as done' }),
    ).toHaveAttribute('aria-checked', 'true'),
  );
  expect(screen.getByText('1 open · 2 done')).toBeInTheDocument();
});

test('ticking a task reloads what runs, because its card may have stopped a clock', async () => {
  const runningCard: RunningItemRecord = {
    id: 'event-card',
    kind: 'tracked',
    title: 'Ship the backend',
    categoryId: null,
    startsAt: new Date().toISOString(),
    endsAt: null,
    finishedAt: null,
    lastAnsweredAt: null,
    timeZone: null,
    series: null,
    task: null,
    isScheduleBlock: false,
    source: { kind: 'card', id: 'card-ship', boardId: 'board-personal' },
    estimateMinutes: null,
    sourceName: 'Personal',
  };
  let runningRecords = [runningCard];
  backendServer.use(
    http.get('/backend/tracking/running', () => HttpResponse.json(runningRecords)),
    http.get('/backend/account/time-tracking', () =>
      HttpResponse.json({
        checkInsEnabled: true,
        checkInIntervalMinutes: 30,
        firstCheckInMinutes: 30,
        workingHoursStart: '16:00',
        workingHoursEnd: '02:00',
        trackedCategoryId: null,
        calendarTimeZone: null,
      }),
    ),
    http.post('/backend/tasks/task-review/complete', () => {
      runningRecords = [];
      return answerWith(todayTasks);
    }),
  );
  const user = userEvent.setup();
  renderWithToaster(
    <TrackingProvider>
      <TrackingPill />
      <TasksPage />
    </TrackingProvider>,
  );
  expect(await screen.findByRole('button', { name: 'Finish Ship the backend' })).toBeVisible();

  await user.click(
    await screen.findByRole('checkbox', { name: 'Mark Review the check-in flow as done' }),
  );

  await waitFor(() =>
    expect(
      screen.queryByRole('button', { name: 'Finish Ship the backend' }),
    ).not.toBeInTheDocument(),
  );
});

test('a failed write rolls back and says why', async () => {
  backendServer.use(
    http.post('/backend/tasks/task-review/complete', () =>
      HttpResponse.json({ error: 'internal server error' }, { status: 500 }),
    ),
  );
  const user = await openTasksPage();
  const reviewCheckbox = screen.getByRole('checkbox', {
    name: 'Mark Review the check-in flow as done',
  });

  await user.click(reviewCheckbox);

  expect(await screen.findByText('Something broke on our side')).toBeInTheDocument();
  await waitFor(() => expect(reviewCheckbox).toHaveAttribute('aria-checked', 'false'));
});

test('adding a task sends its name and shows the server list', async () => {
  let receivedBody: unknown;
  backendServer.use(
    http.post('/backend/task-groups/group-today/tasks', async ({ request }) => {
      receivedBody = await request.json();
      return answerWith([...todayTasks, taskRecord('task-new', 'Write the migration', null, 2)]);
    }),
  );
  const user = await openTasksPage();

  await user.type(
    screen.getByRole('textbox', { name: 'Add a task to Today' }),
    'Write the migration{Enter}',
  );

  expect(await screen.findByText('Write the migration')).toBeInTheDocument();
  expect(receivedBody).toEqual({ name: 'Write the migration', parentId: null });
  expect(screen.getByRole('textbox', { name: 'Add a task to Today' })).toHaveValue('');
});

test('adding a subtask sends its parent', async () => {
  let receivedBody: unknown;
  backendServer.use(
    http.post('/backend/task-groups/group-today/tasks', async ({ request }) => {
      receivedBody = await request.json();
      return answerWith([
        ...todayTasks,
        taskRecord('task-child', 'Check the logs', 'task-review', 0),
      ]);
    }),
  );
  const user = await openTasksPage();

  await user.click(
    screen.getByRole('button', { name: 'Add a subtask to Review the check-in flow' }),
  );
  await user.type(screen.getByRole('textbox', { name: 'New subtask' }), 'Check the logs{Enter}');

  expect(await screen.findByText('Check the logs')).toBeInTheDocument();
  expect(receivedBody).toEqual({ name: 'Check the logs', parentId: 'task-review' });
});

test('the Open view hides done tasks and is remembered on this device', async () => {
  backendState.tasksByGroupId['group-today'] = todayTasks.map((task) =>
    task.id === 'task-review' ? { ...task, isDone: true } : task,
  );
  const user = await openTasksPage();

  await user.click(screen.getByRole('radio', { name: 'Open' }));

  expect(screen.queryByText('Review the check-in flow')).not.toBeInTheDocument();
  expect(screen.getByText('Plan the backend')).toBeInTheDocument();
  expect(window.localStorage.getItem('daibx:task-view')).toBe('open');
});

test('only top-level open tasks offer a start button', async () => {
  await openTasksPage();

  expect(screen.getByRole('button', { name: 'Start Review the check-in flow' })).toBeEnabled();
  expect(screen.getByRole('button', { name: 'Start Plan the backend' })).toBeEnabled();
  expect(screen.getByText('Create the Supabase project')).toBeInTheDocument();
  expect(
    screen.queryByRole('button', { name: 'Start Create the Supabase project' }),
  ).not.toBeInTheDocument();
});

test('Start runs a task, and finishing it with Mark it done completes it and its subtasks', async () => {
  let runningRecords: RunningItemRecord[] = [];
  let finishBody: unknown = null;
  backendServer.use(
    http.get('/backend/tracking/running', () => HttpResponse.json(runningRecords)),
    http.get('/backend/account/time-tracking', () =>
      HttpResponse.json({
        checkInsEnabled: true,
        checkInIntervalMinutes: 30,
        firstCheckInMinutes: 30,
        workingHoursStart: '16:00',
        workingHoursEnd: '02:00',
        trackedCategoryId: null,
        calendarTimeZone: null,
      }),
    ),
    http.post('/backend/tasks/:taskId/start', ({ params }) => {
      const startedRecord: RunningItemRecord = {
        id: 'event-plan',
        kind: 'tracked',
        title: 'Plan the backend',
        categoryId: null,
        startsAt: new Date().toISOString(),
        endsAt: null,
        finishedAt: null,
        lastAnsweredAt: null,
        timeZone: null,
        series: null,
        task: null,
        isScheduleBlock: false,
        source: { kind: 'task', id: String(params.taskId), groupId: 'group-today' },
        estimateMinutes: null,
        sourceName: 'Today',
      };
      runningRecords = [startedRecord];
      return HttpResponse.json(startedRecord, { status: 201 });
    }),
    http.post('/backend/tracking/:eventId/finish', async ({ request }) => {
      finishBody = await request.json();
      const finishedTasks = todayTasks.map((task) =>
        task.id === 'task-plan' || task.parentId === 'task-plan' ? { ...task, isDone: true } : task,
      );
      backendState.tasksByGroupId['group-today'] = finishedTasks;
      runningRecords = [];
      return HttpResponse.json({
        event: { id: 'event-plan', endsAt: new Date().toISOString() },
        groupTasks: groupTasksOf(todayGroup, finishedTasks),
      });
    }),
  );
  const user = userEvent.setup();
  renderWithToaster(
    <TrackingProvider>
      <TrackingPill />
      <TasksPage />
    </TrackingProvider>,
  );
  await screen.findByText('Plan the backend');

  await user.click(screen.getByRole('button', { name: 'Start Plan the backend' }));

  expect(
    await screen.findByRole('button', { name: 'Plan the backend is running: show what’s running' }),
  ).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Start Plan the backend' })).not.toBeInTheDocument();

  await user.click(screen.getByRole('button', { name: 'Finish Plan the backend' }));
  await user.click(
    within(screen.getByRole('dialog', { name: 'Finish Plan the backend' })).getByRole('button', {
      name: 'Finish task',
    }),
  );

  expect(await screen.findByText('1 open · 2 done')).toBeInTheDocument();
  expect(finishBody).toMatchObject({ markDone: true });
  expect(
    within(taskRow('Plan the backend')).getByRole('checkbox', { name: /Plan the backend/ }),
  ).toBeChecked();
});

test('creating a group sends its name and opens it', async () => {
  let receivedBody: unknown;
  backendServer.use(
    http.post('/backend/task-groups', async ({ request }) => {
      receivedBody = await request.json();
      const createdGroup = taskGroup('group-chinese', 'Chinese', 0);
      backendState.groups = [createdGroup, ...backendState.groups];
      backendState.tasksByGroupId['group-chinese'] = [];
      return HttpResponse.json(createdGroup, { status: 201 });
    }),
  );
  const user = await openTasksPage();

  await user.click(screen.getAllByRole('button', { name: 'New group' })[0] as HTMLElement);
  const newGroupDialog = screen.getByRole('dialog', { name: 'New group', hidden: true });
  await user.type(
    within(newGroupDialog).getByRole('textbox', { name: 'Name', hidden: true }),
    'Chinese',
  );
  expect(within(newGroupDialog).queryByText('Category')).not.toBeInTheDocument();
  await user.click(
    within(newGroupDialog).getByRole('button', { name: 'Create group', hidden: true }),
  );

  expect(await screen.findByRole('heading', { level: 1, name: 'Chinese' })).toBeInTheDocument();
  expect(receivedBody).toEqual({ name: 'Chinese', shows: null, unchecks: null });
  expect(screen.getByText(/has no tasks yet/)).toBeInTheDocument();
});

test('group settings rename the group', async () => {
  let receivedBody: unknown;
  backendServer.use(
    http.patch('/backend/task-groups/group-today', async ({ request }) => {
      receivedBody = await request.json();
      return HttpResponse.json({ ...todayGroup, name: 'Monday' });
    }),
  );
  const user = await openTasksPage();

  await user.click(screen.getByRole('button', { name: 'Group actions' }));
  await user.click(screen.getByRole('menuitem', { name: 'Group settings', hidden: true }));
  const settingsDialog = screen.getByRole('dialog', { name: 'Group settings', hidden: true });
  const nameInput = within(settingsDialog).getByRole('textbox', { name: 'Name', hidden: true });
  await user.clear(nameInput);
  await user.type(nameInput, 'Monday');
  await user.click(within(settingsDialog).getByRole('button', { name: 'Save', hidden: true }));

  expect(await screen.findByRole('heading', { level: 1, name: 'Monday' })).toBeInTheDocument();
  expect(receivedBody).toEqual({ name: 'Monday', shows: null, unchecks: null });
});

test('deleting a group asks first, then opens the next one', async () => {
  backendServer.use(
    http.delete('/backend/task-groups/group-today', () => {
      backendState.groups = backendState.groups.filter((group) => group.id !== 'group-today');
      return HttpResponse.json({ status: 'deleted' });
    }),
  );
  const user = await openTasksPage();

  await user.click(screen.getByRole('button', { name: 'Group actions' }));
  await user.click(screen.getByRole('menuitem', { name: 'Group settings', hidden: true }));
  await user.click(
    within(screen.getByRole('dialog', { name: 'Group settings', hidden: true })).getByRole(
      'button',
      {
        name: /Delete group/,
        hidden: true,
      },
    ),
  );
  const deleteDialog = screen.getByRole('dialog', { name: 'Delete group', hidden: true });
  expect(within(deleteDialog).getByText(/All 3 of its tasks/)).toBeInTheDocument();
  await user.click(
    within(deleteDialog).getByRole('button', { name: 'Delete group and tasks', hidden: true }),
  );

  expect(await screen.findByText('Ship the frontend')).toBeInTheDocument();
});

test('with no groups it offers to create or import one', async () => {
  backendState.groups = [];
  renderWithToaster(<TasksPage />);

  expect(await screen.findByText('No groups yet')).toBeInTheDocument();
  expect(screen.getAllByRole('button', { name: /Import a group/ }).length).toBeGreaterThan(0);
});

const captureMove = (taskId: string, answer: () => Response) => {
  let receivedBody: unknown;
  backendServer.use(
    http.post(`/backend/tasks/${taskId}/move`, async ({ request }) => {
      receivedBody = await request.json();
      return answer();
    }),
  );
  return () => receivedBody;
};

const movedAnswer = (tasks: TaskRecord[], affectedGroups: unknown[] = []) =>
  HttpResponse.json({ ...groupTasksOf(todayGroup, tasks), affectedGroups });

const topLevelNames = () =>
  [...document.querySelectorAll('ul[aria-label="Tasks"] > li > .group\\/row [data-task-name]')].map(
    (nameElement) => nameElement.textContent,
  );

test('Move down in the task menu moves the task one place down', async () => {
  const readMoveBody = captureMove('task-plan', () =>
    movedAnswer([
      { ...todayTasks[0], position: 1 } as TaskRecord,
      todayTasks[1] as TaskRecord,
      { ...todayTasks[2], position: 0 } as TaskRecord,
    ]),
  );
  const user = await openTasksPage();

  const taskMenu = await openTaskMenu(user, 'Plan the backend');
  await user.click(within(taskMenu).getByRole('menuitem', { name: 'Move down', hidden: true }));

  await waitFor(() =>
    expect(topLevelNames()).toEqual(['Review the check-in flow', 'Plan the backend']),
  );
  expect(readMoveBody()).toEqual({ groupId: 'group-today', parentId: null, position: 1 });
});

test('Move up is off for the first task in its list', async () => {
  const user = await openTasksPage();

  const taskMenu = await openTaskMenu(user, 'Plan the backend');

  expect(within(taskMenu).getByRole('menuitem', { name: 'Move up', hidden: true })).toBeDisabled();
});

test('dragging a task shows where it will land and puts it there', async () => {
  const readMoveBody = captureMove('task-review', () =>
    movedAnswer([
      { ...todayTasks[0], position: 1 } as TaskRecord,
      todayTasks[1] as TaskRecord,
      { ...todayTasks[2], position: 0 } as TaskRecord,
    ]),
  );
  await openTasksPage();
  const dragData = new Map<string, string>();
  const dataTransfer = {
    setData: (dataType: string, dataValue: string) => dragData.set(dataType, dataValue),
    getData: (dataType: string) => dragData.get(dataType) ?? '',
    effectAllowed: 'move',
    dropEffect: 'move',
  };

  fireEvent.dragStart(within(taskRow('Review the check-in flow')).getByTitle('Drag to reorder'), {
    dataTransfer,
  });
  const planRow = taskRow('Plan the backend');
  vi.spyOn(planRow, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 100, 300, 44));
  const dragAt = (dragEventName: 'dragOver' | 'drop', clientY: number) => {
    const dragEvent = createEvent[dragEventName](planRow, { dataTransfer });
    Object.defineProperty(dragEvent, 'clientY', { value: clientY });
    fireEvent(planRow, dragEvent);
  };
  dragAt('dragOver', 140);
  expect(planRow.querySelector('[data-drop-line="below"]')).toBeInTheDocument();
  dragAt('dragOver', 105);
  expect(planRow.querySelector('[data-drop-line="above"]')).toBeInTheDocument();
  dragAt('drop', 105);

  await waitFor(() =>
    expect(topLevelNames()).toEqual(['Review the check-in flow', 'Plan the backend']),
  );
  expect(readMoveBody()).toEqual({ groupId: 'group-today', parentId: null, position: 0 });
});

test('Move to puts a task under a task in another group and updates both counts', async () => {
  const readMoveBody = captureMove('task-plan', () =>
    movedAnswer(
      [{ ...todayTasks[2], position: 0 } as TaskRecord],
      [
        { id: 'group-today', openTaskCount: 1, taskCount: 1 },
        { id: 'group-daibx', openTaskCount: 3, taskCount: 3 },
      ],
    ),
  );
  const user = await openTasksPage();

  const taskMenu = await openTaskMenu(user, 'Plan the backend');
  await user.click(within(taskMenu).getByRole('menuitem', { name: 'Move to…', hidden: true }));
  const moveDialog = screen.getByRole('dialog', { name: 'Move Plan the backend', hidden: true });
  await user.click(within(moveDialog).getByText('DaiBX'));
  await user.click(await within(moveDialog).findByText('Under Ship the frontend'));
  await user.click(within(moveDialog).getByRole('button', { name: 'Move task', hidden: true }));

  await waitFor(() => expect(screen.queryByText('Plan the backend')).not.toBeInTheDocument());
  expect(readMoveBody()).toEqual({ groupId: 'group-daibx', parentId: 'task-ship', position: 0 });
  expect(within(screen.getByRole('button', { name: /^DaiBX/ })).getByText('3')).toBeInTheDocument();
});

test('Move to says when a group’s tasks fail to load, and loads them on Try again', async () => {
  const user = await openTasksPage();
  const taskMenu = await openTaskMenu(user, 'Plan the backend');
  await user.click(within(taskMenu).getByRole('menuitem', { name: 'Move to…', hidden: true }));
  const moveDialog = screen.getByRole('dialog', { name: 'Move Plan the backend', hidden: true });
  backendServer.use(http.get('/backend/task-groups/:groupId/tasks', serverProblem, { once: true }));

  await user.click(within(moveDialog).getByText('DaiBX'));
  const moveAlert = await within(moveDialog).findByRole('alert', { hidden: true });
  expect(
    within(moveDialog).getByRole('button', { name: 'Move task', hidden: true }),
  ).toBeDisabled();
  await user.click(within(moveAlert).getByRole('button', { name: 'Try again', hidden: true }));

  expect(await within(moveDialog).findByText('Under Ship the frontend')).toBeInTheDocument();
});

const chooseImportFile = async (
  user: ReturnType<typeof userEvent.setup>,
  fileName: string,
  fileText: string,
) => {
  await user.click(screen.getAllByRole('button', { name: /Import a group/ })[0] as HTMLElement);
  const importDialog = screen.getByRole('dialog', { name: 'Import a group', hidden: true });
  const fileInput = importDialog.querySelector<HTMLInputElement>('input[type="file"]');
  if (fileInput === null) throw new Error('the import dialog has no file input');
  await user.upload(fileInput, new File([fileText], fileName, { type: 'application/json' }));
  return importDialog;
};

const planFile = {
  name: 'Today',
  tasks: [
    { name: 'DaiBX – Wire the page', tasks: [{ name: 'Check it', tasks: [] }] },
    { name: 'Chinese – Cards', tasks: [] },
  ],
};

test('importing a plan file previews it, sends it as it is and opens the new group', async () => {
  let receivedBody: unknown;
  backendServer.use(
    http.post('/backend/task-groups/import', async ({ request }) => {
      receivedBody = await request.json();
      const importedGroup = taskGroup('group-imported', 'Today', 3);
      return HttpResponse.json(
        groupTasksOf(importedGroup, [
          taskRecord('i1', 'DaiBX – Wire the page', null, 0),
          taskRecord('i2', 'Check it', 'i1', 0),
          taskRecord('i3', 'Chinese – Cards', null, 1),
        ]),
        { status: 201 },
      );
    }),
  );
  const user = await openTasksPage();

  const importDialog = await chooseImportFile(user, '2026-10-29.json', JSON.stringify(planFile));
  expect(within(importDialog).getByText('New group “Today”')).toBeInTheDocument();
  expect(within(importDialog).getByText(/3 tasks · 2 levels deep/)).toBeInTheDocument();
  await user.click(
    within(importDialog).getByRole('button', { name: 'Import group', hidden: true }),
  );

  expect(await screen.findByText('Check it')).toBeInTheDocument();
  expect(receivedBody).toEqual(planFile);
  expect(screen.getAllByRole('button', { name: /^Today/ })).toHaveLength(2);
});

test('a problem the server finds is shown with where it is', async () => {
  backendServer.use(
    http.post('/backend/task-groups/import', () =>
      HttpResponse.json(
        { error: 'every task needs a name', path: 'tasks[0].tasks[0].name' },
        { status: 422 },
      ),
    ),
  );
  const user = await openTasksPage();

  const importDialog = await chooseImportFile(user, 'bad.json', JSON.stringify(planFile));
  await user.click(
    within(importDialog).getByRole('button', { name: 'Import group', hidden: true }),
  );

  expect(await within(importDialog).findByText('Every task needs a name.')).toBeInTheDocument();
  expect(within(importDialog).getByText('tasks[0].tasks[0].name')).toBeInTheDocument();
  expect(
    within(importDialog).getByRole('button', { name: 'Import group', hidden: true }),
  ).toBeDisabled();
});

test('a file that is not JSON is refused before anything is sent', async () => {
  const user = await openTasksPage();

  const importDialog = await chooseImportFile(user, 'notes.json', '{ nope');

  expect(within(importDialog).getByText("The file isn't valid JSON.")).toBeInTheDocument();
  expect(
    within(importDialog).getByRole('button', { name: 'Import group', hidden: true }),
  ).toBeDisabled();
});

describe('group schedules', () => {
  const EVERY_DAY = { frequency: 'daily', interval: 1, ends: { never: true } } as const;
  const inMillis = (millis: number) => new Date(Date.now() + millis).toISOString();
  const notDueDaibxGroup = (): TaskGroup => ({
    ...daibxGroup,
    shows: { repeat: { ...EVERY_DAY }, windowStart: '06:00', windowEnd: '12:00' },
    timetable: { ...ALWAYS_DUE_TIMETABLE, dueNow: false, nextShowsAt: inMillis(86_400_000) },
  });

  test('the list refreshes itself when a group stops being due', async () => {
    backendState.groups = [
      {
        ...todayGroup,
        shows: { repeat: { ...EVERY_DAY }, windowStart: '06:00', windowEnd: '12:00' },
        timetable: { ...ALWAYS_DUE_TIMETABLE, dueUntil: inMillis(100) },
      },
    ];
    await openTasksPage();
    expect(screen.queryByRole('button', { name: /^Not due now/ })).not.toBeInTheDocument();

    backendState.groups = [{ ...notDueDaibxGroup(), id: 'group-today', name: 'Today' }];

    expect(
      await screen.findByRole('button', { name: /^Not due now/ }, { timeout: 3_000 }),
    ).toBeInTheDocument();
  });

  test('coming back to the tab shows tasks the server has unchecked', async () => {
    backendState.tasksByGroupId['group-today'] = todayTasks.map((task) =>
      task.id === 'task-review' ? { ...task, isDone: true } : task,
    );
    await openTasksPage();
    const reviewCheckbox = () =>
      within(taskRow('Review the check-in flow')).getByRole('checkbox', {
        name: /Review the check-in flow/,
      });
    expect(reviewCheckbox()).toBeChecked();

    backendState.tasksByGroupId['group-today'] = structuredClone(todayTasks);
    document.dispatchEvent(new Event('visibilitychange'));

    await waitFor(() => expect(reviewCheckbox()).not.toBeChecked());
  });

  const openNewGroupDialog = async (user: ReturnType<typeof userEvent.setup>) => {
    await user.click(screen.getAllByRole('button', { name: 'New group' })[0] as HTMLElement);
    const newGroupDialog = screen.getByRole('dialog', { name: 'New group', hidden: true });
    await user.type(
      within(newGroupDialog).getByRole('textbox', { name: 'Name', hidden: true }),
      'Practice',
    );
    await user.selectOptions(
      within(newGroupDialog).getByRole('combobox', { name: 'Shows', hidden: true }),
      'daily',
    );
    return newGroupDialog;
  };

  test('the group dialog sends when the group shows and unchecks', async () => {
    let receivedBody: unknown;
    backendServer.use(
      http.post('/backend/task-groups', async ({ request }) => {
        receivedBody = await request.json();
        const createdGroup = taskGroup('group-practice', 'Practice', 0);
        backendState.groups = [createdGroup, ...backendState.groups];
        backendState.tasksByGroupId['group-practice'] = [];
        return HttpResponse.json(createdGroup, { status: 201 });
      }),
    );
    const user = await openTasksPage();

    const newGroupDialog = await openNewGroupDialog(user);
    await pickTime(user, within(newGroupDialog).getByLabelText(/^Shows from, /), '06:00');
    await pickTime(user, within(newGroupDialog).getByLabelText(/^Shows until, /), '12:00');
    await user.selectOptions(
      within(newGroupDialog).getByRole('combobox', { name: 'Unchecks', hidden: true }),
      'daily',
    );
    await pickTime(user, within(newGroupDialog).getByLabelText('At'), '04:00');
    await user.click(
      within(newGroupDialog).getByRole('button', { name: 'Create group', hidden: true }),
    );

    expect(await screen.findByRole('heading', { level: 1, name: 'Practice' })).toBeInTheDocument();
    expect(receivedBody).toEqual({
      name: 'Practice',
      shows: { repeat: EVERY_DAY, windowStart: '06:00', windowEnd: '12:00' },
      unchecks: { repeat: EVERY_DAY, time: '04:00' },
    });
    expect(within(newGroupDialog).queryByLabelText(/^Shows from, 6:00 AM/)).toBeNull();
  });

  test('a window with only a start is refused before anything is sent', async () => {
    let isSent = false;
    backendServer.use(
      http.post('/backend/task-groups', () => {
        isSent = true;
        return HttpResponse.json({}, { status: 201 });
      }),
    );
    const user = await openTasksPage();

    const newGroupDialog = await openNewGroupDialog(user);
    await pickTime(user, within(newGroupDialog).getByLabelText(/^Shows from, /), '06:00');
    await user.click(
      within(newGroupDialog).getByRole('button', { name: 'Create group', hidden: true }),
    );

    expect(await screen.findByText('Finish the window')).toBeInTheDocument();
    expect(isSent).toBe(false);
  });
});
