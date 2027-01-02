import { screen, waitFor, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { toast } from 'sonner';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { announceBoardChanged } from '@/core/board-changed';
import type BoardRecord from '@/features/board/entities/board-record';
import type { BoardCardRecord } from '@/features/board/entities/board-record';
import type CardDetailRecord from '@/features/board/entities/card-detail-record';
import { CARD_ON_ITS_OWN } from '@/features/board/entities/card-item';
import { NO_LIST_AUTOMATIONS } from '@/features/board/entities/list-automations';
import type LinkedTask from '@/features/board/entities/linked-task';
import BoardPage from '@/features/board/pages/board-page';
import startBackendServer from '@/test-support/backend-server';
import renderWithToaster from '@/test-support/render-with-toaster';
import serverProblem from '@/test-support/server-problem';
import { groupTasksOf, taskGroup, taskRecord } from '@/test-support/tasks-page';

const stableRouter = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => stableRouter }));

const backendServer = startBackendServer();

const cardOf = (
  id: string,
  title: string,
  position: number,
  overrides: Partial<BoardCardRecord> = {},
): BoardCardRecord => ({
  ...CARD_ON_ITS_OWN,
  id,
  title,
  listId: 'list-monday',
  position,
  dueDate: null,
  dueTime: null,
  values: [],
  linkedTaskCount: 0,
  doneLinkedTaskCount: 0,
  nextMove: null,
  ...overrides,
});

const stepOf = (id: string, name: string, groupId: string, isDone = false): LinkedTask => ({
  id,
  name,
  isDone,
  groupId,
  groupName: groupId === 'group-morning' ? 'Morning' : 'House',
  depth: 0,
});

const choresGroup = taskGroup('group-house', 'House', 2);

let board: BoardRecord;
let stepsByCardId: Record<string, LinkedTask[]>;
let notesByCardId: Record<string, string>;
let boardLoadCount: number;
let removedCardIds: string[];

const cardNamed = (cardId: string) => {
  const foundCard = board.cards.find((card) => card.id === cardId);
  if (foundCard === undefined) throw new Error(`${cardId} is not on the board`);
  return foundCard;
};

const changeCard = (cardId: string, cardChanges: Partial<BoardCardRecord>) => {
  board = {
    ...board,
    cards: board.cards.map((card) => (card.id === cardId ? { ...card, ...cardChanges } : card)),
  };
};

const syncStepCounts = (cardId: string) => {
  const steps = stepsByCardId[cardId] ?? [];
  changeCard(cardId, {
    linkedTaskCount: steps.length,
    doneLinkedTaskCount: steps.filter((step) => step.isDone).length,
  });
};

const detailOf = (cardId: string): CardDetailRecord => ({
  card: cardNamed(cardId),
  notes: notesByCardId[cardId] ?? '',
  linkedTasks: stepsByCardId[cardId] ?? [],
  trackedEventCount: 0,
  schedules: [],
  triggers: { started: null, finished: null },
  archived: null,
});

const setDoneOnServer = (taskId: string, isDone: boolean) => {
  const taskCard = board.cards.find((card) => card.taskId === taskId);
  if (taskCard !== undefined) changeCard(taskCard.id, { isDone });
  for (const [cardId, steps] of Object.entries(stepsByCardId)) {
    stepsByCardId[cardId] = steps.map((step) => (step.id === taskId ? { ...step, isDone } : step));
    syncStepCounts(cardId);
  }
  return HttpResponse.json(groupTasksOf(choresGroup, []));
};

beforeEach(() => {
  window.localStorage.clear();
  window.history.replaceState(null, '', '/board');
  boardLoadCount = 0;
  removedCardIds = [];
  stepsByCardId = {
    'card-bins': [stepOf('task-bags', 'Buy bags', 'group-house')],
    'card-morning': [
      stepOf('task-water', 'Drink water', 'group-morning', true),
      stepOf('task-walk', 'Walk', 'group-morning'),
    ],
  };
  notesByCardId = {};
  board = {
    board: { id: 'board-week', name: 'My week' },
    lists: ['Monday', 'Tuesday', 'Wednesday'].map((name, position) => ({
      id: `list-${name.toLowerCase()}`,
      name,
      position,
      archiveAfter: null,
      ...NO_LIST_AUTOMATIONS,
    })),
    cards: [
      cardOf('card-gift', 'Gift ideas', 0),
      cardOf('card-bins', 'Take the bins out', 1, {
        kind: 'task',
        taskId: 'task-bins',
        groupId: 'group-house',
        groupName: 'House',
        dueDate: '2030-01-07',
        dueTime: '23:59',
        linkedTaskCount: 1,
      }),
      cardOf('card-morning', 'Morning', 2, {
        kind: 'group',
        groupId: 'group-morning',
        groupName: 'Morning',
        linkedTaskCount: 2,
        doneLinkedTaskCount: 1,
      }),
    ],
    properties: [],
    recheckAt: null,
  };
  backendServer.use(
    http.get('/backend/categories', () => HttpResponse.json([])),
    http.get('/backend/boards', () => HttpResponse.json([board.board])),
    http.get('/backend/boards/:boardId', () => {
      boardLoadCount += 1;
      return HttpResponse.json(board);
    }),
    http.get('/backend/cards/:cardId', ({ params }) =>
      HttpResponse.json(detailOf(String(params.cardId))),
    ),
    http.patch('/backend/cards/:cardId', async ({ params, request }) => {
      const cardId = String(params.cardId);
      const { notes, ...cardChanges } = (await request.json()) as Partial<BoardCardRecord> & {
        notes?: string;
      };
      if (notes !== undefined) notesByCardId[cardId] = notes;
      changeCard(cardId, cardChanges);
      return HttpResponse.json(board);
    }),
    http.post('/backend/cards/:cardId/steps', async ({ params, request }) => {
      const cardId = String(params.cardId);
      const { name } = (await request.json()) as { name: string };
      const { kind, groupId, title } = cardNamed(cardId);
      const stepGroupId = groupId ?? 'group-created';
      if (kind === 'card') {
        changeCard(cardId, { kind: 'group', groupId: stepGroupId, groupName: title });
      }
      stepsByCardId[cardId] = [
        ...(stepsByCardId[cardId] ?? []),
        stepOf(`task-${name}`, name, stepGroupId),
      ];
      syncStepCounts(cardId);
      return HttpResponse.json(detailOf(cardId), { status: 201 });
    }),
    http.put('/backend/cards/:cardId/group', async ({ params, request }) => {
      const cardId = String(params.cardId);
      const { groupId } = (await request.json()) as { groupId: string };
      changeCard(cardId, { kind: 'task', taskId: 'task-made', groupId, groupName: 'House' });
      return HttpResponse.json(detailOf(cardId));
    }),
    http.delete('/backend/cards/:cardId/group', ({ params }) => {
      const cardId = String(params.cardId);
      changeCard(cardId, { ...CARD_ON_ITS_OWN });
      return HttpResponse.json(detailOf(cardId));
    }),
    http.delete('/backend/cards/:cardId/place', ({ params }) => {
      const cardId = String(params.cardId);
      removedCardIds.push(cardId);
      board = { ...board, cards: board.cards.filter((card) => card.id !== cardId) };
      return HttpResponse.json(board);
    }),
    http.post('/backend/tasks/:taskId/complete', ({ params }) =>
      setDoneOnServer(String(params.taskId), true),
    ),
    http.post('/backend/tasks/:taskId/reopen', ({ params }) =>
      setDoneOnServer(String(params.taskId), false),
    ),
    http.get('/backend/task-groups', () => HttpResponse.json([choresGroup])),
    http.get('/backend/task-groups/:groupId/tasks', () =>
      HttpResponse.json(
        groupTasksOf(choresGroup, [taskRecord('task-bins', 'Take the bins out', null, 0)]),
      ),
    ),
  );
});
afterEach(() => {
  stableRouter.push.mockReset();
  toast.dismiss();
});

const openItem = async (cardTitle: string, shownPart = 'Steps') => {
  const user = userEvent.setup();
  renderWithToaster(<BoardPage />);
  await user.click(await screen.findByRole('button', { name: new RegExp(`^${cardTitle}`) }));
  const panel = screen.getByRole('dialog', { name: 'Card details' });
  await within(panel).findByRole('heading', { name: shownPart });
  await within(panel).findByPlaceholderText('Add a step');
  return { user, panel };
};

const actionNames = () =>
  within(screen.getByLabelText('Item actions'))
    .getAllByRole('menuitem', { hidden: true })
    .map((menuItem) => menuItem.textContent);

const chooseAction = (user: UserEvent, actionLabel: string) =>
  user.click(screen.getByRole('menuitem', { name: actionLabel, hidden: true }));

const addStep = async (user: UserEvent, panel: HTMLElement, stepName: string) => {
  await user.type(within(panel).getByRole('textbox', { name: 'New step' }), `${stepName}{Enter}`);
};

describe('a card on its own', () => {
  test('has no tick and no planning, and offers a group', async () => {
    const { panel } = await openItem('Gift ideas');

    expect(within(panel).queryByRole('checkbox')).not.toBeInTheDocument();
    expect(within(panel).queryByText('Planning')).not.toBeInTheDocument();
    expect(within(panel).getByRole('button', { name: 'Put in a group' })).toBeInTheDocument();
    expect(actionNames()).toEqual(['Move to…', 'Put in a group…', 'Archive', 'Delete card']);
  });

  test('its first step makes it a group', async () => {
    const { user, panel } = await openItem('Gift ideas');

    await addStep(user, panel, 'Ask Ana');

    expect(
      await within(panel).findByRole('checkbox', { name: 'Mark Ask Ana as done' }),
    ).toBeInTheDocument();
    expect(within(panel).getByRole('link', { name: 'Gift ideas' })).toHaveAttribute(
      'href',
      '/tasks?group=group-created',
    );
    expect(within(panel).queryByText(/The first step makes this card/)).not.toBeInTheDocument();
  });

  test('a step that fails to save stays typed', async () => {
    const { user, panel } = await openItem('Gift ideas');
    backendServer.use(http.post('/backend/cards/:cardId/steps', serverProblem));

    await addStep(user, panel, 'Ask Ana');

    expect(await screen.findByText('Something broke on our side')).toBeInTheDocument();
    expect(within(panel).getByRole('textbox', { name: 'New step' })).toHaveValue('Ask Ana');
  });

  test('putting it in a group makes it a task there', async () => {
    const { user, panel } = await openItem('Gift ideas');

    await user.click(within(panel).getByRole('button', { name: 'Put in a group' }));
    const groupDialog = screen.getByRole('dialog', { name: 'Put Gift ideas in a group' });
    await within(groupDialog).findByRole('combobox', { name: 'Group' });
    await user.click(within(groupDialog).getByRole('button', { name: 'Put in the group' }));

    expect(
      await within(panel).findByRole('checkbox', { name: 'Mark Gift ideas as done' }),
    ).toBeInTheDocument();
    expect(within(panel).getByRole('link', { name: 'House' })).toHaveAttribute(
      'href',
      '/tasks?group=group-house&task=task-made',
    );
  });
});

describe('a task on the board', () => {
  test('shows its group, its due time to the minute, and its steps', async () => {
    const { panel } = await openItem('Take the bins out');

    expect(within(panel).getByRole('link', { name: 'House' })).toBeInTheDocument();
    expect(within(panel).getByText('My week · Monday')).toBeInTheDocument();
    expect(within(panel).getByRole('button', { name: 'Due time, 11:59 PM' })).toBeInTheDocument();
    expect(within(panel).getByText('0 of 1 done')).toBeInTheDocument();
    expect(actionNames()).toEqual([
      'Move to…',
      'Take off the board',
      'Archive',
      'Delete task and card',
    ]);
  });

  test('ticks from its tile, and a failed tick goes back', async () => {
    const user = userEvent.setup();
    renderWithToaster(<BoardPage />);
    const tileTick = await screen.findByRole('checkbox', {
      name: 'Mark Take the bins out as done',
    });

    await user.click(tileTick);
    await waitFor(() => expect(cardNamed('card-bins').isDone).toBe(true));
    expect(tileTick).toBeChecked();

    backendServer.use(http.post('/backend/tasks/:taskId/reopen', serverProblem));
    await user.click(tileTick);

    expect(await screen.findByText('Something broke on our side')).toBeInTheDocument();
    expect(tileTick).toBeChecked();
  });

  test('ticking and adding steps saves, and a failed tick goes back', async () => {
    const { user, panel } = await openItem('Take the bins out');
    const bagsTick = within(panel).getByRole('checkbox', { name: 'Mark Buy bags as done' });

    await user.click(bagsTick);
    expect(await within(panel).findByText('1 of 1 done')).toBeInTheDocument();
    await waitFor(() => expect(cardNamed('card-bins').doneLinkedTaskCount).toBe(1));
    await addStep(user, panel, 'Wash the bin');
    expect(await within(panel).findByText('1 of 2 done')).toBeInTheDocument();

    backendServer.use(http.post('/backend/tasks/:taskId/complete', serverProblem));
    await user.click(within(panel).getByRole('checkbox', { name: 'Mark Wash the bin as done' }));

    expect(await screen.findByText('Something broke on our side')).toBeInTheDocument();
    expect(within(panel).getByText('1 of 2 done')).toBeInTheDocument();
  });

  test('a step opens on the Tasks page', async () => {
    const { user, panel } = await openItem('Take the bins out');

    await user.click(within(panel).getByRole('button', { name: 'Open Buy bags' }));

    expect(stableRouter.push).toHaveBeenCalledWith('/tasks?group=group-house&task=task-bags');
  });

  test('planning loads when it is opened, saves, and goes back when the save fails', async () => {
    const savedChanges: unknown[] = [];
    backendServer.use(
      http.patch('/backend/tasks/:taskId', async ({ request }) => {
        savedChanges.push(await request.json());
        return HttpResponse.json(
          groupTasksOf(choresGroup, [
            taskRecord('task-bins', 'Take the bins out', null, 0, { estimateMinutes: 15 }),
          ]),
        );
      }),
    );
    const { user, panel } = await openItem('Take the bins out');

    await user.click(within(panel).getByText('Planning'));
    const estimateBox = await within(panel).findByRole('textbox', { name: 'Estimate' });
    await user.type(estimateBox, '15m{Enter}');
    await waitFor(() => expect(savedChanges).toEqual([{ estimateMinutes: 15 }]));

    backendServer.use(http.patch('/backend/tasks/:taskId', serverProblem));
    await user.clear(estimateBox);
    await user.type(estimateBox, '30m{Enter}');

    expect(await screen.findByText('Something broke on our side')).toBeInTheDocument();
    expect(estimateBox).toHaveValue('15m');
  });

  test('a failed due change puts the old one back', async () => {
    const { user, panel } = await openItem('Take the bins out');
    backendServer.use(http.patch('/backend/cards/:cardId', serverProblem));

    await user.click(within(panel).getByRole('button', { name: 'Clear due time' }));

    expect(await screen.findByText('Something broke on our side')).toBeInTheDocument();
    expect(within(panel).getByRole('button', { name: 'Due time, 11:59 PM' })).toBeInTheDocument();
  });

  test('comes off the board without asking when nothing would be lost', async () => {
    const { user } = await openItem('Take the bins out');

    await chooseAction(user, 'Take off the board');

    await waitFor(() => expect(removedCardIds).toEqual(['card-bins']));
    expect(screen.queryByRole('button', { name: /^Take the bins out/ })).not.toBeInTheDocument();
  });

  test('asks first when its notes would be lost', async () => {
    notesByCardId['card-bins'] = 'Green bin on even weeks';
    const { user } = await openItem('Take the bins out');

    await chooseAction(user, 'Take off the board');
    const confirmDialog = await screen.findByRole('dialog', {
      name: 'Take “Take the bins out” off the board?',
    });

    expect(removedCardIds).toEqual([]);
    expect(within(confirmDialog).getByText(/Its notes will be lost/)).toBeInTheDocument();
    await user.click(within(confirmDialog).getByRole('button', { name: 'Take it off' }));
    await waitFor(() => expect(removedCardIds).toEqual(['card-bins']));
  });

  test('deleting it says the task goes too', async () => {
    const { user } = await openItem('Take the bins out');

    await chooseAction(user, 'Delete task and card');

    expect(
      within(screen.getByRole('dialog', { name: 'Delete “Take the bins out”?' })).getByText(
        /This deletes the task and its card\. 1 step goes with it\./,
      ),
    ).toBeInTheDocument();
  });
});

describe('a group on the board', () => {
  test('has no tick of its own, and its tasks are its steps', async () => {
    const { panel } = await openItem('Morning');

    expect(
      within(panel).queryByRole('checkbox', { name: 'Mark Morning as done' }),
    ).not.toBeInTheDocument();
    expect(within(panel).getByText('1 of 2 done')).toBeInTheDocument();
    expect(within(panel).getByRole('link', { name: 'Morning' })).toHaveAttribute(
      'href',
      '/tasks?group=group-morning',
    );
    expect(actionNames()).not.toContain('Keep only the card');
  });

  test('an empty one can become only a card again', async () => {
    stepsByCardId['card-morning'] = [];
    syncStepCounts('card-morning');
    const { user, panel } = await openItem('Morning');

    await chooseAction(user, 'Keep only the card');

    expect(
      await within(panel).findByRole('button', { name: 'Put in a group' }),
    ).toBeInTheDocument();
  });
});

test('deleting a column says what is deleted and what only leaves the board', async () => {
  const user = userEvent.setup();
  renderWithToaster(<BoardPage />);
  const mondayColumn = await screen.findByRole('region', { name: 'Monday' });

  await user.click(
    within(mondayColumn).getByRole('menuitem', { name: 'Delete list', hidden: true }),
  );

  expect(
    screen.getByText(
      /1 card of its own is deleted with it\. 2 tasks and groups only come off the board/,
    ),
  ).toBeInTheDocument();
});

test('a task saved on another page refreshes the open board', async () => {
  const { panel } = await openItem('Morning');
  const loadsBefore = boardLoadCount;
  setDoneOnServer('task-walk', true);

  announceBoardChanged();

  expect(await within(panel).findByText('2 of 2 done')).toBeInTheDocument();
  expect(boardLoadCount).toBeGreaterThan(loadsBefore);
});

test('the board refreshes when a group on it unchecks', async () => {
  board = { ...board, recheckAt: new Date(Date.now() - 5_000).toISOString() };
  renderWithToaster(<BoardPage />);
  await screen.findByText('1/2');
  stepsByCardId['card-morning'] = (stepsByCardId['card-morning'] ?? []).map((step) => ({
    ...step,
    isDone: false,
  }));
  syncStepCounts('card-morning');
  board = { ...board, recheckAt: null };

  expect(await screen.findByText('0/2')).toBeInTheDocument();
});
