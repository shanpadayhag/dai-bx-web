import { afterEach, expect, it, vi } from 'vitest';
import { contactEmail } from './build-settings';

afterEach(() => vi.unstubAllEnvs());

it('reads the contact address', () => {
  vi.stubEnv('CONTACT_EMAIL', ' owner@example.test ');
  expect(contactEmail()).toBe('owner@example.test');
});

it.each([
  '',
  '[SENSITIVE]',
  'owner',
  'owner@',
  '@example.test',
  'owner@example',
  'a b@example.test',
])('stops the build when the contact address is %j', (settingValue) => {
  vi.stubEnv('CONTACT_EMAIL', settingValue);
  expect(() => contactEmail()).toThrow('CONTACT_EMAIL');
});
