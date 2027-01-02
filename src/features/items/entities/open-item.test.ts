import { expect, test } from 'vitest';
import type BoardRecord from '@/features/board/entities/board-record';
import type { BoardCardRecord } from '@/features/board/entities/board-record';
import { CARD_ON_ITS_OWN } from '@/features/board/entities/card-item';
import type CardDetailRecord from '@/features/board/entities/card-detail-record';
import { NO_LIST_AUTOMATIONS } from '@/features/board/entities/list-automations';
import openItemOf from '@/features/items/entities/open-item';

const giftCard: BoardCardRecord = {
  ...CARD_ON_ITS_OWN,
  id: 'c1',
  title: 'Gift ideas',
  listId: 'l1',
  position: 0,
  dueDate: null,
  dueTime: null,
  values: [],
  linkedTaskCount: 0,
  doneLinkedTaskCount: 0,
  nextMove: null,
};

const weekBoard: BoardRecord = {
  board: { id: 'b1', name: 'My week' },
  lists: [{ id: 'l1', name: 'Monday', position: 0, archiveAfter: null, ...NO_LIST_AUTOMATIONS }],
  cards: [giftCard],
  properties: [],
  recheckAt: null,
};

const giftDetail: CardDetailRecord = {
  card: giftCard,
  notes: 'Ask Ana',
  linkedTasks: [],
  trackedEventCount: 0,
  schedules: [],
  triggers: { started: null, finished: null },
  archived: null,
};

test('an item opens from the board before its details arrive', () => {
  expect(openItemOf(weekBoard, 'c1', null)).toMatchObject({ isLoaded: false, notes: '' });
  expect(openItemOf(weekBoard, 'c1', giftDetail)).toMatchObject({
    isLoaded: true,
    notes: 'Ask Ana',
    cardArchive: null,
  });
});

test('details of another card never fill the open one', () => {
  const otherDetail = { ...giftDetail, card: { ...giftCard, id: 'c2' } };

  expect(openItemOf(weekBoard, 'c1', otherDetail)).toMatchObject({ isLoaded: false, notes: '' });
});

test('a card off the board opens only when it is archived', () => {
  const emptyBoard = { ...weekBoard, cards: [] };

  expect(openItemOf(emptyBoard, 'c1', giftDetail)).toBeNull();
  expect(
    openItemOf(emptyBoard, 'c1', {
      ...giftDetail,
      archived: { at: '2026-12-08T09:00:00.000Z', how: 'byHand' },
    })?.cardArchive,
  ).not.toBeNull();
});
