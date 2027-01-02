import { expect, test } from 'vitest';
import type CardSchedule from '@/features/board/entities/card-schedule';
import describeAutomation from '@/features/board/entities/describe-automation';

const dailySchedule: CardSchedule = {
  id: 'schedule-daily',
  kind: 'repeating',
  targetListId: 'list-monday',
  targetListName: 'Monday',
  localStart: '2027-01-04T06:00',
  repeatRule: { frequency: 'daily', interval: 1, ends: { never: true } },
  timeZone: 'Asia/Manila',
  calendarBlock: null,
  nextRunAt: null,
  isPaused: false,
};

const noTriggers = { started: null, finished: null };

test('with nothing set, the card stays where it is', () => {
  expect(describeAutomation([], noTriggers)).toBe('Stays here when done');
});

test('one schedule is spelled out with its column’s own name', () => {
  expect(describeAutomation([dailySchedule], noTriggers)).toBe(
    'Moves to Monday daily at 6:00 AM · Stays here when done',
  );
  expect(
    describeAutomation(
      [{ ...dailySchedule, kind: 'once', repeatRule: null, isPaused: true }],
      noTriggers,
    ),
  ).toBe('Moves to Monday on Mon 4 Jan at 6:00 AM (paused) · Stays here when done');
});

test('several schedules are counted, and both moves are named', () => {
  expect(
    describeAutomation([dailySchedule, dailySchedule], {
      started: { listId: 'list-tuesday', listName: 'Tuesday' },
      finished: { listId: null, listName: null },
    }),
  ).toBe('2 schedules · Moves to Tuesday when started · Moves to a deleted column when done');
});
