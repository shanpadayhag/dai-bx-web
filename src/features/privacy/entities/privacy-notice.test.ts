import { createHash } from 'node:crypto';
import { expect, test } from 'vitest';
import {
  noticeCookies,
  serviceProviders,
  storedItems,
} from '@/features/privacy/entities/privacy-notice';

const RECORDED_NAMES_FINGERPRINT = 'd8fe387108277082';

test('the page names exactly the data, companies and cookies in the privacy record', () => {
  const recordedNames = [
    ...storedItems.flatMap((storedItem) => storedItem.recordedAs),
    ...serviceProviders.map((serviceProvider) => serviceProvider.recordedAs),
    ...noticeCookies.map((noticeCookie) => noticeCookie.name),
  ];

  const fingerprint = createHash('sha256')
    .update(recordedNames.toSorted().join('\n'))
    .digest('hex')
    .slice(0, 16);

  expect(
    fingerprint,
    'change docs/security/gdpr-notes.md in the api repo too, then the fingerprint in both repos',
  ).toBe(RECORDED_NAMES_FINGERPRINT);
});
