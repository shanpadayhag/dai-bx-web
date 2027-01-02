import { describe, expect, test } from 'vitest';
import {
  firstDueGroupId,
  groupSections,
  shownTaskGroups,
} from '@/features/tasks/entities/group-sections';
import { ALWAYS_DUE_TIMETABLE } from '@/features/tasks/entities/group-schedule';
import type TaskGroup from '@/features/tasks/entities/task-group';

const taskGroup = (id: string, dueNow: boolean, hidden = false): TaskGroup => ({
  id,
  name: id,
  openTaskCount: 1,
  taskCount: 1,
  hidden,
  shows: null,
  unchecks: null,
  card: null,
  timetable: { ...ALWAYS_DUE_TIMETABLE, dueNow },
});

const idsOf = (taskGroups: readonly TaskGroup[]) => taskGroups.map(({ id }) => id);

describe('groupSections', () => {
  test('sorts due, not due and hidden groups, keeping their order', () => {
    const sections = groupSections([
      taskGroup('a', true),
      taskGroup('b', false),
      taskGroup('c', true),
      taskGroup('d', true, true),
      taskGroup('e', false, true),
    ]);

    expect(idsOf(sections.dueGroups)).toEqual(['a', 'c']);
    expect(idsOf(sections.notDueGroups)).toEqual(['b']);
    expect(idsOf(sections.hiddenGroups)).toEqual(['d', 'e']);
  });

  test.each([
    ['due', [taskGroup('b', false), taskGroup('c', true, true)], 'dueGroups'],
    ['not due', [taskGroup('a', true), taskGroup('c', true, true)], 'notDueGroups'],
    ['hidden', [taskGroup('a', true), taskGroup('b', false)], 'hiddenGroups'],
  ] as const)('leaves the %s section empty when it has no group', (_, taskGroups, sectionName) => {
    expect(groupSections(taskGroups)[sectionName]).toEqual([]);
  });
});

test('the first due group is never a hidden one', () => {
  expect(firstDueGroupId([taskGroup('a', true, true), taskGroup('b', true)])).toBe('b');
  expect(firstDueGroupId([taskGroup('a', true, true), taskGroup('b', false)])).toBeNull();
});

test('the shown groups are every group that is not hidden', () => {
  expect(idsOf(shownTaskGroups([taskGroup('a', true, true), taskGroup('b', false)]))).toEqual([
    'b',
  ]);
});
