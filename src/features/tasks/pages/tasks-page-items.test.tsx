import { screen, waitFor, within } from '@testing-library/react';
import type { UserEvent } from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import type BoardRecord from '@/features/board/entities/board-record';
import type { BoardCardRecord } from '@/features/board/entities/board-record';
import type CardDetailRecord from '@/features/board/entities/card-detail-record';
import { NO_LIST_AUTOMATIONS } from '@/features/board/entities/list-automations';
import BoardPropertyKind from '@/features/board/enums/board-property-kind';
import type TaskCard from '@/features/tasks/entities/task-card';
import type { GroupCard } from '@/features/tasks/entities/task-group';
import type TaskRecord from '@/features/tasks/entities/task-record';
import {
  answerWith,
  openDetails,
  openTaskMenu,
  openTasksPage,
  startTasksBackend,
  taskRow,
} from '@/test-support/tasks-page';
import serverProblem from '@/test-support/server-problem';

const stableRouter = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => stableRouter }));

const { backendServer, backendState } = startTasksBackend();

const REVIEW_NAME = 'Review the check-in flow';

const reviewCard: TaskCard = {
  id: 'card-review',
  title: REVIEW_NAME,
  boardId: 'board-week',
  boardName: 'My week',
  listId: 'list-monday',
  listName: 'Monday',
  isArchived: false,
};

const groupCard: GroupCard = {
  id: 'card-today',
  boardId: 'board-week',
  boardName: 'My week',
  listId: 'list-tuesday',
  listName: 'Tuesday',
  isArchived: false,
  due: { date: '2020-01-06', time: '23:59' },
};

const boardCard: BoardCardRecord = {
  id: 'card-review',
  title: REVIEW_NAME,
  kind: 'task',
  taskId: 'task-review',
  groupId: 'group-today',
  groupName: 'Today',
  isDone: false,
  listId: 'list-monday',
  position: 0,
  dueDate: null,
  dueTime: null,
  values: [],
  linkedTaskCount: 0,
  doneLinkedTaskCount: 0,
  nextMove: null,
};

const weekBoard: BoardRecord = {
  board: { id: 'board-week', name: 'My week' },
  lists: ['Monday', 'Tuesday'].map((name, position) => ({
    id: `list-${name.toLowerCase()}`,
    name,
    position,
    archiveAfter: null,
    ...NO_LIST_AUTOMATIONS,
  })),
  cards: [boardCard],
  properties: [
    {
      id: 'property-room',
      name: 'Room',
      kind: BoardPropertyKind.Text,
      position: 0,
      options: [],
    },
  ],
  recheckAt: null,
};

let cardNotes: string;
let isCardArchived: boolean;
let removedCardIds: string[];
let placements: { path: string; listId: string }[];

const changeTask = (taskId: string, taskChanges: Partial<TaskRecord>) => {
  backendState.tasksByGroupId['group-today'] = (
    backendState.tasksByGroupId['group-today'] ?? []
  ).map((task) => (task.id === taskId ? { ...task, ...taskChanges } : task));
};

const giveGroupCard = (card: GroupCard | null) => {
  backendState.groups = backendState.groups.map((group) =>
    group.id === 'group-today' ? { ...group, card } : group,
  );
};

beforeEach(() => {
  cardNotes = '';
  isCardArchived = false;
  removedCardIds = [];
  placements = [];
  const recordPlacement = async ({ request }: { request: Request }) => {
    const { listId } = (await request.json()) as { listId: string };
    placements.push({ path: new URL(request.url).pathname, listId });
    return HttpResponse.json(weekBoard);
  };
  backendServer.use(
    http.get('/backend/categories', () => HttpResponse.json([])),
    http.get('/backend/boards', () => HttpResponse.json([weekBoard.board])),
    http.get('/backend/boards/board-week', () => HttpResponse.json(weekBoard)),
    http.get('/backend/cards/:cardId', ({ params }) => {
      const cardDetail: CardDetailRecord = {
        card: {
          ...boardCard,
          id: String(params.cardId),
          kind: params.cardId === 'card-today' ? 'group' : 'task',
          listId: isCardArchived ? null : 'list-monday',
          position: isCardArchived ? null : 0,
        } as CardDetailRecord['card'],
        notes: cardNotes,
        linkedTasks: [],
        trackedEventCount: 0,
        schedules: [],
        triggers: { started: null, finished: null },
        archived: isCardArchived ? { at: '2026-12-08T09:00:00.000Z', how: 'byHand' } : null,
      };
      return HttpResponse.json(cardDetail);
    }),
    http.patch('/backend/cards/:cardId', async ({ request }) => {
      cardNotes = ((await request.json()) as { notes: string }).notes;
      return HttpResponse.json(weekBoard);
    }),
    http.put('/backend/cards/:cardId/values/:propertyId', serverProblem),
    http.post('/backend/cards/card-review/archive', () => {
      isCardArchived = true;
      changeTask('task-review', {
        card: { ...reviewCard, listId: null, listName: null, isArchived: true },
      });
      return HttpResponse.json({ status: 'archived' });
    }),
    http.delete('/backend/cards/:cardId/place', ({ params }) => {
      removedCardIds.push(String(params.cardId));
      changeTask('task-review', { card: null });
      giveGroupCard(null);
      return HttpResponse.json(weekBoard);
    }),
    http.put('/backend/tasks/:taskId/card', (answerDetails) => {
      changeTask('task-review', { card: { ...reviewCard, listName: 'Tuesday' } });
      return recordPlacement(answerDetails);
    }),
    http.put('/backend/task-groups/:groupId/card', (answerDetails) => {
      giveGroupCard({ ...groupCard, due: null });
      return recordPlacement(answerDetails);
    }),
  );
});

const itemAction = (menuLabel: string, actionLabel: string) =>
  within(screen.getByLabelText(menuLabel, { selector: '[role=menu]' })).getByRole('menuitem', {
    name: actionLabel,
    hidden: true,
  });

const choosePlace = async (user: UserEvent, targetName: string, listName: string) => {
  const putDialog = await screen.findByRole('dialog', { name: `Put ${targetName} on the board` });
  await user.selectOptions(
    await within(putDialog).findByRole('combobox', { name: 'Column' }),
    listName,
  );
  await user.click(within(putDialog).getByRole('button', { name: 'Put on the board' }));
};

describe('a task that is not on a board', () => {
  test('shows no card parts, and goes on the board from the panel', async () => {
    const user = await openTasksPage();
    const detailsPanel = await openDetails(user, REVIEW_NAME);

    for (const absentPart of ['Notes', 'Automation', 'History']) {
      expect(within(detailsPanel).queryByText(absentPart)).not.toBeInTheDocument();
    }
    expect(within(detailsPanel).getByText('Planning')).toBeInTheDocument();
    await user.click(within(detailsPanel).getByRole('button', { name: 'Put on the board' }));
    await choosePlace(user, REVIEW_NAME, 'Tuesday');

    expect(
      await within(taskRow(REVIEW_NAME)).findByRole('link', { name: 'On the board: Tuesday' }),
    ).toBeInTheDocument();
    expect(placements).toEqual([
      { path: '/backend/tasks/task-review/card', listId: 'list-tuesday' },
    ]);
  });

  test('only a task at the top can go on the board', async () => {
    const user = await openTasksPage();
    const taskMenu = await openTaskMenu(user, 'Create the Supabase project');

    expect(within(taskMenu).queryByText('Put on the board…')).not.toBeInTheDocument();
  });

  test('with no board yet it says where to make one', async () => {
    backendServer.use(http.get('/backend/boards', () => HttpResponse.json([])));
    const user = await openTasksPage();
    const taskMenu = await openTaskMenu(user, REVIEW_NAME);

    await user.click(within(taskMenu).getByRole('menuitem', { name: 'Put on the board…' }));

    expect(await screen.findByText(/There’s no board yet/)).toBeInTheDocument();
    expect(
      within(screen.getByRole('dialog', { name: `Put ${REVIEW_NAME} on the board` })).getByRole(
        'button',
        { name: 'Put on the board' },
      ),
    ).toBeDisabled();
  });
});

describe('a task on a board', () => {
  beforeEach(() => changeTask('task-review', { card: reviewCard }));

  test('shows every part, and its notes save from here', async () => {
    const user = await openTasksPage();
    const detailsPanel = await openDetails(user, REVIEW_NAME);

    await user.click(await within(detailsPanel).findByRole('button', { name: 'Edit' }));
    await user.type(
      within(detailsPanel).getByRole('textbox', { name: 'Notes, in Markdown' }),
      'Ask for the draft',
    );
    await user.click(within(detailsPanel).getByRole('button', { name: 'Done' }));

    expect(await within(detailsPanel).findByText('Ask for the draft')).toBeInTheDocument();
    expect(cardNotes).toBe('Ask for the draft');
    for (const shownPart of ['Planning', 'Automation', 'History']) {
      expect(within(detailsPanel).getByText(shownPart)).toBeInTheDocument();
    }
  });

  test('a board property that fails to save goes back', async () => {
    const user = await openTasksPage();
    const detailsPanel = await openDetails(user, REVIEW_NAME);
    await user.type(await within(detailsPanel).findByLabelText('Room'), 'Kitchen{Enter}');

    expect(await screen.findByText('Something broke on our side')).toBeInTheDocument();
    await waitFor(() => expect(within(detailsPanel).getByLabelText('Room')).toHaveValue(''));
  });

  test('a card that fails to load says so, and the task still works', async () => {
    backendServer.use(http.get('/backend/cards/:cardId', serverProblem, { once: true }));
    const user = await openTasksPage();
    const detailsPanel = await openDetails(user, REVIEW_NAME);

    const cardAlert = await within(detailsPanel).findByRole('alert');
    expect(within(detailsPanel).getByText('Planning')).toBeInTheDocument();
    await user.click(within(cardAlert).getByRole('button', { name: 'Try again' }));

    expect(await within(detailsPanel).findByText('History')).toBeInTheDocument();
  });

  test('archives from its menu and says it is archived', async () => {
    const user = await openTasksPage();
    const detailsPanel = await openDetails(user, REVIEW_NAME);
    await within(detailsPanel).findByRole('button', { name: 'Edit' });

    await user.click(itemAction('Item actions', 'Archive'));

    expect(await within(detailsPanel).findByText(/^Archived on .*, by hand$/)).toBeInTheDocument();
    expect(
      await within(taskRow(REVIEW_NAME)).findByRole('link', { name: 'On the board: Archived' }),
    ).toHaveAttribute('href', '/board?board=board-week&archived-card=card-review');
  });

  test('comes off at once when nothing is lost, and asks when its notes are', async () => {
    cardNotes = 'Ask for the draft';
    const user = await openTasksPage();
    const taskMenu = await openTaskMenu(user, REVIEW_NAME);

    await user.click(within(taskMenu).getByRole('menuitem', { name: 'Take off the board' }));
    const confirmDialog = await screen.findByRole('dialog', { name: /off the board\?$/ });
    expect(removedCardIds).toEqual([]);
    await user.click(within(confirmDialog).getByRole('button', { name: 'Take it off' }));

    await waitFor(() => expect(removedCardIds).toEqual(['card-review']));
    await waitFor(() =>
      expect(within(taskRow(REVIEW_NAME)).queryByRole('link')).not.toBeInTheDocument(),
    );
  });

  test('ticking it tells an open board', async () => {
    const onBoardChanged = vi.fn();
    window.addEventListener('daibx:board-changed', onBoardChanged);
    backendServer.use(
      http.post('/backend/tasks/task-review/complete', () => {
        changeTask('task-review', { isDone: true });
        return answerWith(backendState.tasksByGroupId['group-today'] ?? []);
      }),
    );
    const user = await openTasksPage();

    await user.click(screen.getByRole('checkbox', { name: `Mark ${REVIEW_NAME} as done` }));

    await waitFor(() => expect(onBoardChanged).toHaveBeenCalled());
    window.removeEventListener('daibx:board-changed', onBoardChanged);
  });

  test('deleting it says its card goes too', async () => {
    const user = await openTasksPage();
    const taskMenu = await openTaskMenu(user, REVIEW_NAME);

    await user.click(within(taskMenu).getByRole('menuitem', { name: 'Delete' }));

    expect(await screen.findByText(`Deleted “${REVIEW_NAME}” and its card`)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Undo' }));
  });
});

describe('a group on a board', () => {
  test('a repeating group goes on the board from its menu', async () => {
    backendState.groups = backendState.groups.map((group) =>
      group.id === 'group-today'
        ? {
            ...group,
            unchecks: {
              repeat: {
                frequency: 'weekly',
                interval: 1,
                weekdays: ['mon'],
                ends: { never: true },
              },
              time: '04:00',
            },
          }
        : group,
    );
    const user = await openTasksPage();

    await user.click(screen.getByRole('button', { name: 'Group actions' }));
    await user.click(itemAction('Group actions', 'Put on the board…'));
    await choosePlace(user, 'Today', 'Tuesday');

    expect(
      await screen.findByRole('link', { name: 'On the board: My week · Tuesday' }),
    ).toHaveAttribute('href', '/board?board=board-week&card=card-today');
    expect(placements).toEqual([
      { path: '/backend/task-groups/group-today/card', listId: 'list-tuesday' },
    ]);
  });

  test('shows its column and due under its name, and says its card goes when deleted', async () => {
    giveGroupCard(groupCard);
    const user = await openTasksPage();

    expect(screen.getByRole('link', { name: 'On the board: My week · Tuesday' })).toBeVisible();
    expect(screen.getByText(/^Overdue · .*11:59 PM$/)).toBeInTheDocument();
    expect(
      within(screen.getByRole('navigation', { name: 'Task groups' })).getByText(/^Tuesday · Due/),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Group actions' }));
    await user.click(itemAction('Group actions', 'Delete group'));
    expect(screen.getByText(/Its card on the board goes too/)).toBeInTheDocument();
  });
});

describe('importing a file that names cards', () => {
  const chooseImportFile = async (user: UserEvent) => {
    await user.click(screen.getByRole('button', { name: 'Import a group' }));
    await user.upload(
      screen.getByLabelText(/Choose a \.json file/),
      new File(
        [JSON.stringify({ name: 'Plan', tasks: [{ name: 'Pay rent', card: 'card-rent' }] })],
        'plan.json',
        { type: 'application/json' },
      ),
    );
  };

  test('says which tasks arrive without their card, and why', async () => {
    backendServer.use(
      http.post('/backend/task-groups/import/preview', () =>
        HttpResponse.json({
          plainTasks: [{ taskName: 'Pay rent', cardTitle: 'Rent', reason: 'group' }],
        }),
      ),
    );
    const user = await openTasksPage();

    await chooseImportFile(user);

    expect(await screen.findByText('1 task arrives without its card')).toBeInTheDocument();
    expect(screen.getByText('“Pay rent”: the card “Rent” is already a group.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Import group' })).toBeEnabled();
  });

  test('a card that does not exist is a problem with the file', async () => {
    backendServer.use(
      http.post('/backend/task-groups/import/preview', () =>
        HttpResponse.json({ error: 'No card has that id', path: 'tasks[0].card' }, { status: 422 }),
      ),
    );
    const user = await openTasksPage();

    await chooseImportFile(user);

    expect(await screen.findByText('tasks[0].card')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Import group' })).toBeDisabled();
  });
});
