import { describe, expect, test } from 'vitest';
import type MoveEffects from '@/features/board/entities/move-effects';
import {
  describeMoveEffects,
  describePastMoveEffects,
} from '@/features/board/entities/move-effects';

const moveEffects = (overrides: Partial<MoveEffects>): MoveEffects => ({
  moveId: 'move-1',
  startedClock: false,
  stoppedClockCount: 0,
  completedTaskCount: 0,
  ...overrides,
});

describe('what a move did', () => {
  test.each([
    [{ startedClock: true }, 'Clock started', 'started the clock'],
    [{ stoppedClockCount: 1 }, 'Clock stopped', 'stopped the clock'],
    [{ stoppedClockCount: 2 }, '2 clocks stopped', 'stopped 2 clocks'],
    [{ completedTaskCount: 1 }, '1 task done', 'marked 1 task done'],
    [
      { stoppedClockCount: 1, completedTaskCount: 3 },
      'Clock stopped · 3 tasks done',
      'stopped the clock · marked 3 tasks done',
    ],
    [
      { stoppedClockCount: 1, startedClock: true },
      'Clock stopped · clock started',
      'stopped the clock · started the clock',
    ],
    [
      { stoppedClockCount: 2, completedTaskCount: 3, startedClock: true },
      '2 clocks stopped · 3 tasks done · clock started',
      'stopped 2 clocks · marked 3 tasks done · started the clock',
    ],
  ])('%o', (overrides, messageText, historyText) => {
    expect(describeMoveEffects(moveEffects(overrides))).toBe(messageText);
    expect(describePastMoveEffects(moveEffects(overrides))).toBe(historyText);
  });
});
