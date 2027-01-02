import { expect, test } from 'vitest';
import type LinkedTask from '@/features/board/entities/linked-task';
import {
  countSteps,
  stepsUnderTask,
  withStepDone,
  withStepName,
} from '@/features/items/entities/item-steps';
import { taskRecord } from '@/test-support/tasks-page';

const step = (id: string, depth: number, isDone = false): LinkedTask => ({
  id,
  name: id,
  isDone,
  groupId: 'group-errands',
  groupName: 'Errands',
  depth,
});

const nestedSteps = [step('pack', 0), step('socks', 1), step('shoes', 1), step('leave', 0)];

const doneIds = (steps: readonly LinkedTask[]) =>
  steps.filter(({ isDone }) => isDone).map(({ id }) => id);

test('the steps of a task are its subtasks, in order, each under its parent', () => {
  const steps = stepsUnderTask(
    {
      group: { id: 'group-errands', name: 'Errands' },
      tasks: [
        taskRecord('trip', 'Trip', null, 0),
        taskRecord('leave', 'Leave', 'trip', 1),
        taskRecord('pack', 'Pack', 'trip', 0),
        taskRecord('socks', 'Socks', 'pack', 0),
        taskRecord('other', 'Other', null, 1),
      ],
    },
    'trip',
  );

  expect(steps.map(({ id, depth }) => [id, depth])).toEqual([
    ['pack', 0],
    ['socks', 1],
    ['leave', 0],
  ]);
  expect(steps[0]?.groupName).toBe('Errands');
});

test('only direct steps are counted', () => {
  expect(countSteps([step('pack', 0, true), step('socks', 1, true), step('leave', 0)])).toEqual({
    stepCount: 2,
    doneStepCount: 1,
  });
  expect(countSteps([])).toEqual({ stepCount: 0, doneStepCount: 0 });
});

test('ticking a step ticks everything under it', () => {
  expect(doneIds(withStepDone(nestedSteps, 'pack', true))).toEqual(['pack', 'socks', 'shoes']);
  expect(doneIds(withStepDone(nestedSteps, 'leave', true))).toEqual(['leave']);
});

test('reopening a step reopens what it is under and nothing else', () => {
  const doneSteps = nestedSteps.map((nestedStep) => ({ ...nestedStep, isDone: true }));

  expect(doneIds(withStepDone(doneSteps, 'shoes', false))).toEqual(['socks', 'leave']);
  expect(doneIds(withStepDone(doneSteps, 'missing', false))).toHaveLength(4);
});

test('a step takes its new name', () => {
  expect(withStepName(nestedSteps, 'leave', 'Go').map(({ name }) => name)).toEqual([
    'pack',
    'socks',
    'shoes',
    'Go',
  ]);
});
