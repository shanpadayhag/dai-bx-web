import { expect, test } from 'vitest';
import buildCrashReport from '@/features/crash-reports/actions/build-crash-report';

const SITE_ORIGIN = 'https://dai-bx.test';

const crashWithStack = (stackText: string) =>
  Object.assign(new TypeError('my private note is undefined'), { stack: stackText });

const reportOf = (caughtError: unknown, pagePath = '/board') =>
  buildCrashReport({ caughtError, pagePath, siteOrigin: SITE_ORIGIN });

test('reads our own script positions from a Chrome stack and leaves the message out', () => {
  const chromeStack = [
    'TypeError: my private note is undefined',
    '    at t (https://dai-bx.test/_next/static/chunks/0a~b-c_1.js:1:4821)',
    '    at https://dai-bx.test/_next/static/chunks/ab12.js?dpl=dpl_1:2:7',
    '    at injected (chrome-extension://abc/content.js:1:1)',
    '    at other (https://elsewhere.test/_next/static/chunks/ab12.js:1:1)',
  ].join('\n');

  const crashReport = reportOf(crashWithStack(chromeStack));

  expect(crashReport).toMatchObject({
    kind: 'TypeError',
    page: '/board',
    frames: [
      { file: '/_next/static/chunks/0a~b-c_1.js', line: 1, column: 4821 },
      { file: '/_next/static/chunks/ab12.js', line: 2, column: 7 },
    ],
  });
  expect(crashReport?.version).toMatch(/^\d+\.\d+\.\d+$/);
  expect(JSON.stringify(crashReport)).not.toContain('private');
});

test('reads a Safari or Firefox stack', () => {
  const safariStack = 't@https://dai-bx.test/_next/static/chunks/ab12.js:1:99\n[native code]';

  expect(reportOf(crashWithStack(safariStack))?.frames).toEqual([
    { file: '/_next/static/chunks/ab12.js', line: 1, column: 99 },
  ]);
});

test('keeps the first ten positions', () => {
  const longStack = Array.from(
    { length: 14 },
    (_, frameIndex) => `at t (https://dai-bx.test/_next/static/chunks/ab.js:1:${frameIndex + 1})`,
  ).join('\n');

  const frames = reportOf(crashWithStack(longStack))?.frames;

  expect(frames).toHaveLength(10);
  expect(frames?.at(-1)?.column).toBe(10);
});

test('reports nothing from another page, from another script, or for something that is no error', () => {
  const ownStack = 'at t (https://dai-bx.test/_next/static/chunks/ab.js:1:1)';

  expect(reportOf(crashWithStack(ownStack), '/changelog')).toBeNull();
  expect(reportOf(crashWithStack('at t (chrome-extension://abc/content.js:1:1)'))).toBeNull();
  expect(reportOf('a thrown text')).toBeNull();
});
