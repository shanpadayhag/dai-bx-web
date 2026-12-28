import { expect, test } from 'vitest';
import { readEstimateMinutes, readPlanBetween } from '@/features/tasks/entities/task-field-changes';

test('reads an estimate, and an empty one as none', () => {
  expect(readEstimateMinutes('1h 30m')).toBe(90);
  expect(readEstimateMinutes('')).toBeNull();
});

test('refuses an estimate it cannot read', () => {
  expect(() => readEstimateMinutes('soon')).toThrow(
    expect.objectContaining({ title: 'Check the estimate' }),
  );
});

test('reads a window, also one past midnight, and refuses an empty one', () => {
  expect(readPlanBetween('22:00', '02:00')).toEqual({ start: '22:00', end: '02:00' });
  expect(() => readPlanBetween('09:00', '09:00')).toThrow(
    expect.objectContaining({ title: 'Check the window' }),
  );
});
