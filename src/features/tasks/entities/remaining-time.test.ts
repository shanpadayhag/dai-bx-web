import { expect, test } from 'vitest';
import { remainingMinutes } from '@/features/tasks/entities/remaining-time';

const task = (
  id: string,
  parentId: string | null,
  estimateMinutes: number | null,
  isDone = false,
) => ({ id, parentId, estimateMinutes, isDone });

test.each([
  ['no tasks', [], null],
  ['no estimates', [task('a', null, null), task('b', 'a', null)], null],
  ['open top-level estimates', [task('a', null, 30), task('b', null, 45)], 75],
  ['a done task left out', [task('a', null, 30), task('b', null, 45, true)], 30],
  ['a task’s own estimate over its subtasks’', [task('a', null, 90), task('b', 'a', 20)], 90],
  [
    'open subtasks when the parent has none, at any depth',
    [
      task('a', null, null),
      task('b', 'a', 20),
      task('c', 'a', 40, true),
      task('d', 'a', null),
      task('e', 'd', 15),
    ],
    35,
  ],
  ['a parent whose subtasks have no estimate', [task('a', null, null), task('b', 'a', null)], null],
  ['only done subtasks', [task('a', null, null), task('b', 'a', 20, true)], null],
])('adds up %s', (_, tasks, expectedMinutes) => {
  expect(remainingMinutes(tasks)).toBe(expectedMinutes);
});
