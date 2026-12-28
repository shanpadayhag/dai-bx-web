import { expect, test } from 'vitest';
import { openTaskRecords } from '@/features/tasks/entities/open-task-records';
import type TaskRecord from '@/features/tasks/entities/task-record';

const taskRecord = (id: string, parentId: string | null, isDone: boolean): TaskRecord => ({
  id,
  name: id,
  parentId,
  position: 0,
  isDone,
  estimateMinutes: null,
  card: null,
  trackedEventCount: 0,
  priority: 'normal',
  due: null,
  planBetween: null,
});

const taskRecords = [
  taskRecord('open', null, false),
  taskRecord('done', null, true),
  taskRecord('done-parent', null, true),
  taskRecord('done-child', 'done-parent', true),
];

const shownIds = (recentlyTickedIds: readonly string[]) =>
  openTaskRecords(taskRecords, new Set(recentlyTickedIds)).map(({ id }) => id);

test('leaves out done tasks', () => {
  expect(shownIds([])).toEqual(['open']);
});

test('keeps a task ticked a moment ago, with its parents', () => {
  expect(shownIds(['done-child'])).toEqual(['open', 'done-parent', 'done-child']);
});
