import { expect, test } from 'vitest';
import buildSecurityTxt from '@/core/config/security-txt';

test('security.txt names the private form first, then the address, and lasts under a year and a day', () => {
  expect(
    buildSecurityTxt({
      reportFormUrl: 'https://forge.test/report',
      contactEmail: 'owner@daibx.test',
      siteOrigin: 'https://daibx.test',
      builtAt: new Date('2027-01-05T08:30:00.123Z'),
    }),
  ).toBe(
    [
      'Contact: https://forge.test/report',
      'Contact: mailto:owner@daibx.test',
      'Expires: 2028-01-05T08:30:00Z',
      'Preferred-Languages: en',
      'Canonical: https://daibx.test/.well-known/security.txt',
      'Policy: https://daibx.test/security',
      '',
    ].join('\n'),
  );
});
