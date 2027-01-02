import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { toast } from 'sonner';
import { afterEach, beforeEach, vi } from 'vitest';
import { COMPUTER_WIDTH_QUERY } from '@/core/use-media-query';
import { ALWAYS_DUE_TIMETABLE } from '@/features/tasks/entities/group-schedule';
import type { GroupTasks } from '@/features/tasks/entities/group-tasks';
import type TaskGroup from '@/features/tasks/entities/task-group';
import type TaskRecord from '@/features/tasks/entities/task-record';
import TasksPage from '@/features/tasks/pages/tasks-page';
import startBackendServer from '@/test-support/backend-server';
import renderWithToaster from '@/test-support/render-with-toaster';

export const taskRecord = (
  id: string,
  name: string,
  parentId: string | null,
  position: number,
  overrides: Partial<TaskRecord> = {},
): TaskRecord => ({
  id,
  name,
  parentId,
  position,
  isDone: false,
  estimateMinutes: null,
  card: null,
  trackedEventCount: 0,
  priority: 'normal',
  due: null,
  planBetween: null,
  ...overrides,
});

export const taskGroup = (
  id: string,
  name: string,
  taskCount: number,
  overrides: Partial<TaskGroup> = {},
): TaskGroup => ({
  id,
  name,
  openTaskCount: taskCount,
  taskCount,
  hidden: false,
  shows: null,
  unchecks: null,
  card: null,
  timetable: ALWAYS_DUE_TIMETABLE,
  ...overrides,
});

export const todayGroup = taskGroup('group-today', 'Today', 3);
export const daibxGroup = taskGroup('group-daibx', 'DaiBX', 1);

export const todayTasks: TaskRecord[] = [
  taskRecord('task-plan', 'Plan the backend', null, 0),
  taskRecord('task-supabase', 'Create the Supabase project', 'task-plan', 0, {
    estimateMinutes: 20,
  }),
  taskRecord('task-review', 'Review the check-in flow', null, 1),
];

export const groupTasksOf = (
  { id, name }: Pick<TaskGroup, 'id' | 'name'>,
  tasks: TaskRecord[],
): GroupTasks => {
  const openCount = tasks.filter((task) => !task.isDone).length;
  return { group: { id, name }, tasks, openCount, doneCount: tasks.length - openCount };
};

export const answerWith = (tasks: TaskRecord[]) =>
  HttpResponse.json(groupTasksOf(todayGroup, tasks));

export const showAtWidth = (isComputer: boolean) => {
  vi.mocked(window.matchMedia).mockImplementation(
    (mediaQuery) =>
      ({
        matches: isComputer && mediaQuery === COMPUTER_WIDTH_QUERY,
        media: mediaQuery,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      }) as unknown as MediaQueryList,
  );
};

export const startTasksBackend = () => {
  const backendServer = startBackendServer();
  const backendState: {
    groups: TaskGroup[];
    tasksByGroupId: Record<string, TaskRecord[]>;
  } = { groups: [], tasksByGroupId: {} };

  beforeEach(() => {
    window.localStorage.clear();
    window.history.replaceState(null, '', '/tasks');
    showAtWidth(true);
    backendState.groups = [structuredClone(todayGroup), structuredClone(daibxGroup)];
    backendState.tasksByGroupId = {
      'group-today': structuredClone(todayTasks),
      'group-daibx': [taskRecord('task-ship', 'Ship the frontend', null, 0)],
    };
    backendServer.use(
      http.get('/backend/task-groups', () => HttpResponse.json(backendState.groups)),
      http.get('/backend/task-groups/:taskGroupId/tasks', ({ params }) => {
        const foundGroup = backendState.groups.find((group) => group.id === params.taskGroupId);
        if (foundGroup === undefined)
          return HttpResponse.json({ error: 'not found' }, { status: 404 });
        return HttpResponse.json(
          groupTasksOf(foundGroup, backendState.tasksByGroupId[foundGroup.id] ?? []),
        );
      }),
    );
  });
  afterEach(() => {
    toast.dismiss();
    showAtWidth(false);
  });

  return { backendServer, backendState };
};

export const openTasksPage = async (user = userEvent.setup()) => {
  renderWithToaster(<TasksPage />);
  await screen.findByText('Plan the backend');
  return user;
};

export const taskRow = (taskName: string) => {
  const nameElement = screen.getByText(taskName, { selector: '[data-task-name] *' });
  const row = nameElement.closest<HTMLElement>('.group\\/row');
  if (row === null) throw new Error(`${taskName} has no row`);
  return row;
};

export const taskNameButton = (taskName: string) => screen.getByRole('button', { name: taskName });

export const openTaskMenu = async (user: ReturnType<typeof userEvent.setup>, taskName: string) => {
  await user.click(screen.getByRole('button', { name: `More actions for ${taskName}` }));
  return screen.getByRole('menu', { name: 'Task actions', hidden: true });
};

export const openDetails = async (user: ReturnType<typeof userEvent.setup>, taskName: string) => {
  await user.click(taskNameButton(taskName));
  return screen.getByRole('dialog', { name: `Details of ${taskName}` });
};
