import { expect, test } from 'vitest';

test('fails on purpose to prove a failing test blocks a merge', () => {
  expect('merged').toBe('refused');
});
