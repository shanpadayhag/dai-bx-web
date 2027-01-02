import { expect, test } from 'vitest';
import {
  countCardsByFate,
  describeBoardDeletion,
  describeItemDeletion,
  describeListDeletion,
  describePropertyUseDeletion,
} from '@/features/board/entities/delete-summary';

const countsOf = (ownCardCount: number, sharedCardCount = 0) => ({ ownCardCount, sharedCardCount });

test('only a card on its own is deleted with its column', () => {
  expect(countCardsByFate([{ kind: 'card' }, { kind: 'task' }, { kind: 'group' }])).toEqual(
    countsOf(1, 2),
  );
});

test('a board deletion names its lists, its cards and what only leaves it', () => {
  expect(describeBoardDeletion(1, countsOf(1))).toBe(
    'Its 1 list and 1 card are deleted with it, along with its properties.',
  );
  expect(describeBoardDeletion(5, countsOf(8, 3))).toBe(
    'Its 5 lists and 8 cards are deleted with it, along with its properties. 3 tasks and groups only come off the board and stay on the Tasks page.',
  );
  expect(describeBoardDeletion(0, countsOf(0))).toBe('It has no lists.');
});

test('a list deletion gives both numbers', () => {
  expect(describeListDeletion(countsOf(0))).toBe('It has no cards.');
  expect(describeListDeletion(countsOf(1))).toBe('Its 1 card is deleted with it.');
  expect(describeListDeletion(countsOf(4))).toBe('All 4 of its cards are deleted with it.');
  expect(describeListDeletion(countsOf(0, 1))).toBe(
    'No card is deleted. 1 task or group only comes off the board and stays on the Tasks page.',
  );
  expect(describeListDeletion(countsOf(1, 1))).toBe(
    '1 card of its own is deleted with it. 1 task or group only comes off the board and stays on the Tasks page.',
  );
  expect(describeListDeletion(countsOf(2, 3))).toBe(
    '2 cards of their own are deleted with it. 3 tasks and groups only come off the board and stay on the Tasks page.',
  );
});

test('an item deletion says that both sides go', () => {
  expect(describeItemDeletion('card', 0)).toBe('Its notes and properties go with it.');
  expect(describeItemDeletion('task', 0)).toBe('This deletes the task and its card.');
  expect(describeItemDeletion('task', 1)).toBe(
    'This deletes the task and its card. 1 step goes with it.',
  );
  expect(describeItemDeletion('group', 5)).toBe(
    'This deletes the group and its card. 5 steps go with it.',
  );
});

test('a property or option deletion names the cards it clears', () => {
  expect(describePropertyUseDeletion(0)).toBe('No card uses it.');
  expect(describePropertyUseDeletion(7)).toBe('It’s cleared from the 7 cards that use it.');
  expect(describePropertyUseDeletion(1)).toBe('It’s cleared from the 1 card that uses it.');
});
