import { expect, test } from 'vitest';
import { formatDue, formatPlanBetween, isDuePast } from '@/features/tasks/entities/task-planning';

test('names the due day relative to today', () => {
  expect(formatDue({ date: '2026-11-20', time: null }, '2026-11-20')).toBe('Today');
  expect(formatDue({ date: '2026-11-21', time: '09:30' }, '2026-11-20')).toBe('Tomorrow 9:30 AM');
  expect(formatDue({ date: '2026-11-24', time: null }, '2026-11-20')).toBe('Tue 24 Nov');
  expect(isDuePast({ date: '2026-11-19', time: null }, '2026-11-20')).toBe(true);
  expect(isDuePast({ date: '2026-11-20', time: null }, '2026-11-20')).toBe(false);
});

test('writes a window as start–end', () => {
  expect(formatPlanBetween({ start: '22:00', end: '02:00' })).toBe('10:00 PM – 2:00 AM');
});
