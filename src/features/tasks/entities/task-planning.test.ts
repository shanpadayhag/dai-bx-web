import { expect, test } from 'vitest';
import {
  describePlanning,
  formatDue,
  formatPlanBetween,
  isDuePast,
} from '@/features/tasks/entities/task-planning';

test('names the due day relative to today', () => {
  expect(formatDue({ date: '2026-11-20', time: null }, '2026-11-20')).toBe('Today');
  expect(formatDue({ date: '2026-11-21', time: '09:30' }, '2026-11-20')).toBe('Tomorrow 9:30 AM');
  expect(formatDue({ date: '2026-11-24', time: null }, '2026-11-20')).toBe('Tue 24 Nov');
});

test.each([
  ['a day is past once the next one starts', '2026-11-19', null, '2026-11-20T00:00', true],
  ['a day is not past while it lasts', '2026-11-20', null, '2026-11-20T23:59', false],
  ['a time today is past once it is reached', '2026-11-20', '18:00', '2026-11-20T18:00', true],
  ['a time today is not past before it', '2026-11-20', '18:00', '2026-11-20T17:59', false],
  ['a later day is never past', '2026-11-21', '06:00', '2026-11-20T18:00', false],
])('%s', (_, date, time, currentWallClock, isPast) => {
  expect(isDuePast({ date, time }, currentWallClock)).toBe(isPast);
});

test('writes a window as start–end', () => {
  expect(formatPlanBetween({ start: '22:00', end: '02:00' })).toBe('10:00 PM – 2:00 AM');
});

test('planning reads as what is set, or nothing set', () => {
  expect(describePlanning({ estimateMinutes: null, priority: 'normal', planBetween: null })).toBe(
    'Nothing set',
  );
  expect(
    describePlanning({
      estimateMinutes: 90,
      priority: 'high',
      planBetween: { start: '13:00', end: '17:00' },
    }),
  ).toBe('1h 30m · High priority · 1:00 – 5:00 PM');
});
