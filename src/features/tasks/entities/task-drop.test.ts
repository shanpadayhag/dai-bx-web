import { expect, test } from 'vitest';
import { placeOfDrop } from '@/features/tasks/entities/task-drop';
import type TaskRecord from '@/features/tasks/entities/task-record';

const taskRecord = (id: string, parentId: string | null, position: number): TaskRecord => ({
  id,
  name: id,
  parentId,
  position,
  isDone: false,
  estimateMinutes: null,
  card: null,
  trackedEventCount: 0,
  priority: 'normal',
  due: null,
  planBetween: null,
});

const taskRecords = [
  taskRecord('a', null, 0),
  taskRecord('a1', 'a', 0),
  taskRecord('b', null, 1),
  taskRecord('c', null, 2),
];

test.each([
  ['above the first row', 'c', 'a', 'above', false, { parentId: null, position: 0 }],
  ['below a closed row', 'a', 'c', 'below', false, { parentId: null, position: 2 }],
  ['above a row it already precedes', 'a', 'b', 'above', false, { parentId: null, position: 0 }],
  [
    'below an open parent, as its first subtask',
    'c',
    'a',
    'below',
    true,
    { parentId: 'a', position: 0 },
  ],
  ['beside a subtask', 'c', 'a1', 'below', false, { parentId: 'a', position: 1 }],
] as const)('lands %s', (_, draggedTaskId, targetTaskId, placement, isTargetExpanded, expected) => {
  expect(
    placeOfDrop({ taskRecords, draggedTaskId, targetTaskId, placement, isTargetExpanded }),
  ).toEqual(expected);
});

test('refuses a drop on the task itself or inside it', () => {
  const dropOn = (targetTaskId: string) =>
    placeOfDrop({
      taskRecords,
      draggedTaskId: 'a',
      targetTaskId,
      placement: 'below',
      isTargetExpanded: false,
    });
  expect(dropOn('a')).toBeNull();
  expect(dropOn('a1')).toBeNull();
});
