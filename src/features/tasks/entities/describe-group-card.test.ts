import { expect, test } from 'vitest';
import describeGroupCard from '@/features/tasks/entities/describe-group-card';
import type { GroupCard } from '@/features/tasks/entities/task-group';

const groupCard: GroupCard = {
  id: 'c1',
  boardId: 'b1',
  boardName: 'My week',
  listId: 'l1',
  listName: 'Tuesday',
  isArchived: false,
  due: null,
};

test('a group card reads as its column, with its due after it', () => {
  expect(describeGroupCard(groupCard, '2027-01-02')).toBe('Tuesday');
  expect(
    describeGroupCard({ ...groupCard, due: { date: '2027-01-04', time: '23:59' } }, '2027-01-02'),
  ).toMatch(/^Tuesday · Due .*11:59 PM$/);
});

test('an archived group card says so', () => {
  expect(
    describeGroupCard(
      { ...groupCard, listId: null, listName: null, isArchived: true },
      '2027-01-02',
    ),
  ).toBe('Archived');
});
