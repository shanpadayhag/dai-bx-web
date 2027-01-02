import { expect, test } from 'vitest';
import type { BoardCardRecord } from '@/features/board/entities/board-record';
import { CARD_ON_ITS_OWN } from '@/features/board/entities/card-item';
import type CardScheduleRecord from '@/features/board/entities/card-schedule-record';
import describeTakeOffLoss, { NEW_CARD_NOTES } from '@/features/items/entities/take-off-loss';

const card: BoardCardRecord = {
  ...CARD_ON_ITS_OWN,
  kind: 'task',
  id: 'card-call',
  listId: 'list-monday',
  position: 0,
  title: 'Call',
  dueDate: null,
  dueTime: null,
  values: [],
  linkedTaskCount: 0,
  doneLinkedTaskCount: 0,
  nextMove: null,
};

const schedule = {} as CardScheduleRecord;

test('nothing is lost with untouched notes, no properties and no schedule', () => {
  expect(describeTakeOffLoss({ card, notes: NEW_CARD_NOTES, schedules: [] })).toBeNull();
  expect(describeTakeOffLoss({ card, notes: '  ', schedules: [] })).toBeNull();
});

test('each thing that would be lost is named', () => {
  expect(describeTakeOffLoss({ card, notes: 'Ask for Ana', schedules: [] })).toBe(
    'Its notes will be lost. The task stays on the Tasks page.',
  );
  expect(
    describeTakeOffLoss({
      card: { ...card, kind: 'group', values: [{ propertyId: 'hours', number: '2' }] },
      notes: 'Ask for Ana',
      schedules: [schedule],
    }),
  ).toBe(
    'Its notes, properties and schedule will be lost. The group and its tasks stay on the Tasks page.',
  );
  expect(
    describeTakeOffLoss({ card, notes: NEW_CARD_NOTES, schedules: [schedule, schedule] }),
  ).toBe('Its 2 schedules will be lost. The task stays on the Tasks page.');
});
