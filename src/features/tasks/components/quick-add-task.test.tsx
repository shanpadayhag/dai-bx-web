import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { expect, test, vi } from 'vitest';
import QuickAddButton from '@/features/tasks/components/quick-add-button';
import QuickAddTask from '@/features/tasks/components/quick-add-task';
import { QUICK_ADD_PANEL_ID } from '@/features/tasks/events/open-quick-add';
import TasksPage from '@/features/tasks/pages/tasks-page';
import renderWithToaster from '@/test-support/render-with-toaster';
import serverProblem from '@/test-support/server-problem';
import {
  daibxGroup,
  groupTasksOf,
  startTasksBackend,
  taskGroup,
  todayGroup,
} from '@/test-support/tasks-page';

const stableRouter = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => stableRouter }));

const { backendServer, backendState } = startTasksBackend();

const quickAddPanel = () => {
  const panelElement = document.getElementById(QUICK_ADD_PANEL_ID);
  if (panelElement === null) throw new Error('The quick add panel is missing');
  return panelElement;
};
const isPanelShown = () => quickAddPanel().style.display === 'block';

const renderQuickAdd = () => {
  renderWithToaster(
    <>
      <QuickAddButton />
      <label>
        Notes <input />
      </label>
      <QuickAddTask />
    </>,
  );
  return userEvent.setup();
};

test('N opens the panel on the last opened group, without hidden groups', async () => {
  window.localStorage.setItem('daibx:last-task-group-id', 'group-daibx');
  backendState.groups = [
    todayGroup,
    daibxGroup,
    taskGroup('group-old', 'Old things', 0, { hidden: true }),
  ];
  const user = renderQuickAdd();

  await user.keyboard('n');

  expect(isPanelShown()).toBe(true);
  const groupField = await within(quickAddPanel()).findByLabelText('Group');
  expect(groupField).toHaveValue('group-daibx');
  expect(within(groupField).queryByText('Old things')).toBeNull();
  expect(within(quickAddPanel()).getByLabelText('Name')).toHaveFocus();
  expect(within(quickAddPanel()).getByLabelText('Name')).toHaveValue('');
});

test('Enter adds the task and keeps the panel open for another', async () => {
  let sentBody: unknown = null;
  backendServer.use(
    http.post('/backend/task-groups/group-today/tasks', async ({ request }) => {
      sentBody = await request.json();
      return HttpResponse.json(groupTasksOf(todayGroup, []));
    }),
  );
  const user = renderQuickAdd();
  await user.click(screen.getByRole('button', { name: /New task/ }));
  await within(quickAddPanel()).findByLabelText('Group');

  await user.type(within(quickAddPanel()).getByLabelText('Name'), 'Buy rice{Enter}');

  expect(await screen.findByText('Added “Buy rice” to Today.')).toBeInTheDocument();
  expect(sentBody).toEqual({ name: 'Buy rice', parentId: null });
  expect(within(quickAddPanel()).getByLabelText('Name')).toHaveValue('');
  expect(isPanelShown()).toBe(true);
});

test('a failed add keeps the name and says why', async () => {
  backendServer.use(http.post('/backend/task-groups/group-today/tasks', serverProblem));
  const user = renderQuickAdd();
  await user.keyboard('n');
  await within(quickAddPanel()).findByLabelText('Group');

  await user.type(within(quickAddPanel()).getByLabelText('Name'), 'Buy rice{Enter}');

  expect(
    await within(quickAddPanel()).findByText('Something broke on our side'),
  ).toBeInTheDocument();
  expect(within(quickAddPanel()).getByLabelText('Name')).toHaveValue('Buy rice');
});

test('groups that fail to load offer Try again', async () => {
  backendServer.use(http.get('/backend/task-groups', serverProblem, { once: true }));
  const user = renderQuickAdd();
  await user.keyboard('n');

  await user.click(await within(quickAddPanel()).findByRole('button', { name: 'Try again' }));

  expect(await within(quickAddPanel()).findByLabelText('Group')).toBeInTheDocument();
});

test('N does nothing while typing or with a modifier held', async () => {
  const user = renderQuickAdd();

  await user.type(screen.getByLabelText('Notes'), 'n');
  await user.tab();
  await user.keyboard('{Control>}n{/Control}{Meta>}n{/Meta}');

  expect(isPanelShown()).toBe(false);
});

test('N does nothing with another panel open', async () => {
  const user = renderQuickAdd();
  const openPanel = document.createElement('div');
  openPanel.setAttribute('aria-label', 'Another panel');
  openPanel.setAttribute('role', 'dialog');
  openPanel.setAttribute('popover', 'auto');
  document.body.append(openPanel);
  openPanel.showPopover();

  await user.keyboard('n');
  const isQuickAddShown = isPanelShown();
  openPanel.remove();

  expect(isQuickAddShown).toBe(false);
});

test('on Tasks with a group open, N and the button go to the add field', async () => {
  const user = userEvent.setup();
  renderWithToaster(
    <>
      <QuickAddButton />
      <TasksPage />
      <QuickAddTask />
    </>,
  );
  await screen.findByText('Plan the backend');
  const addField = screen.getByRole('textbox', { name: 'Add a task to Today' });

  await user.keyboard('n');
  await waitFor(() => expect(addField).toHaveFocus());
  expect(addField).toHaveValue('');
  addField.blur();
  await user.click(screen.getByRole('button', { name: /New task/ }));

  expect(addField).toHaveFocus();
  expect(isPanelShown()).toBe(false);
});
