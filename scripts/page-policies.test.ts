import { createHash } from 'node:crypto';
import { describe, expect, test } from 'vitest';
import { buildContentSecurityPolicy } from '@/core/security/security-headers';
import { hashInlineScripts, lockPagePolicies, type RoutesManifest } from './page-policies.ts';

const sha256 = (scriptText: string) =>
  `'sha256-${createHash('sha256').update(scriptText).digest('base64')}'`;

const strictPolicy = buildContentSecurityPolicy(false);

const buildManifest = (contentSecurityPolicy = strictPolicy): RoutesManifest => ({
  version: 3,
  headers: [
    {
      source: '/:path*',
      headers: [
        { key: 'Content-Security-Policy', value: contentSecurityPolicy },
        { key: 'X-Content-Type-Options', value: 'nosniff' },
      ],
      regex: '^(?:/((?:[^/]+?)(?:/(?:[^/]+?))*))?(?:/)?$',
    },
    { source: '/sw.js', headers: [{ key: 'Cache-Control', value: 'no-cache' }], regex: '^/sw$' },
  ],
  staticRoutes: ['kept as it was'],
});

const readPolicy = (routesManifest: RoutesManifest, source: string) =>
  routesManifest.headers
    .findLast((headerRule) => headerRule.source === source)
    ?.headers.find((header) => header.key === 'Content-Security-Policy')?.value;

describe('hashInlineScripts', () => {
  test('hashes every inline script, once each', () => {
    const pageHtml =
      '<head><script>first()</script></head><script id="a">second()</script><script>first()</script>';

    expect(hashInlineScripts(pageHtml)).toEqual([sha256('first()'), sha256('second()')]);
  });

  test('leaves out scripts loaded from a file', () => {
    const pageHtml =
      '<script src="/_next/a.js" async=""></script><script SRC="/b.js"></script><script data-src="x">own()</script>';

    expect(hashInlineScripts(pageHtml)).toEqual([sha256('own()')]);
  });

  test('reads a script whose attribute holds a bracket', () => {
    expect(hashInlineScripts('<script data-note="a > b">run()</script>')).toEqual([
      sha256('run()'),
    ]);
  });

  test('ends a script where a browser does', () => {
    expect(
      hashInlineScripts(
        '<script>one()</script\t\n bar><script>two()</script/><script>three("</scripted>")</script >',
      ),
    ).toEqual([sha256('one()'), sha256('two()'), sha256('three("</scripted>")')]);
  });

  test('hashes line breaks the way a browser reads them', () => {
    expect(hashInlineScripts('<script>one()\r\ntwo()\rthree()</script>')).toEqual([
      sha256('one()\ntwo()\nthree()'),
    ]);
  });
});

describe('lockPagePolicies', () => {
  const pages = [
    { path: '/', html: '<script>home()</script>' },
    { path: '/tasks', html: '<script>tasks()</script>' },
  ];
  const errorPageHtmls = ['<script>missing()</script>', '<script>broken()</script>'];

  test('each page allows its own scripts and the error pages’, and nothing else inline', () => {
    const lockedManifest = lockPagePolicies(buildManifest(), pages, errorPageHtmls);

    const tasksPolicy = readPolicy(lockedManifest, '/tasks');
    expect(tasksPolicy).toContain(
      `script-src 'self' ${sha256('tasks()')} ${sha256('missing()')} ${sha256('broken()')};`,
    );
    expect(tasksPolicy).not.toContain(sha256('home()'));
    expect(tasksPolicy?.match(/script-src[^;]*/)?.[0]).not.toContain('unsafe-inline');
    expect(readPolicy(lockedManifest, '/')).toContain(sha256('home()'));
  });

  test('every other address allows only the error pages’ scripts', () => {
    const lockedManifest = lockPagePolicies(buildManifest(), pages, errorPageHtmls);

    expect(readPolicy(lockedManifest, '/:path*')).toContain(
      `script-src 'self' ${sha256('missing()')} ${sha256('broken()')};`,
    );
  });

  test('page rules come last, match only their page, and leave the rest alone', () => {
    const lockedManifest = lockPagePolicies(buildManifest(), pages, errorPageHtmls);
    const [homeRule, tasksRule] = lockedManifest.headers.slice(-2);

    expect(homeRule?.source).toBe('/');
    expect('/tasks').toMatch(new RegExp(tasksRule?.regex ?? ''));
    expect('/tasks/').toMatch(new RegExp(tasksRule?.regex ?? ''));
    expect('/tasks/more').not.toMatch(new RegExp(tasksRule?.regex ?? ''));
    expect(lockedManifest.headers.slice(1, 2)).toEqual(buildManifest().headers.slice(1));
    expect(lockedManifest.headers[0]?.headers[1]).toEqual({
      key: 'X-Content-Type-Options',
      value: 'nosniff',
    });
    expect(lockedManifest.staticRoutes).toEqual(['kept as it was']);
  });

  test('refuses a page without prerendered HTML', () => {
    expect(() =>
      lockPagePolicies(buildManifest(), [{ path: '/live', html: null }], errorPageHtmls),
    ).toThrow('/live has no prerendered HTML');
  });

  test('refuses a policy over 4 KB', () => {
    const manyScripts = Array.from({ length: 80 }, (_, index) => `<script>s(${index})</script>`);

    expect(() =>
      lockPagePolicies(buildManifest(), [{ path: '/', html: manyScripts.join('') }], []),
    ).toThrow('/ needs a policy of');
  });

  test('refuses a path that would need escaping', () => {
    expect(() =>
      lockPagePolicies(buildManifest(), [{ path: '/a(b)', html: '' }], errorPageHtmls),
    ).toThrow('/a(b)');
  });

  test.each([
    ['another version', { ...buildManifest(), version: 4 }],
    ['no list of headers', { version: 3 }],
    ['no rule for every page', { ...buildManifest(), headers: buildManifest().headers.slice(1) }],
    ['a policy that allows any inline script', buildManifest(buildContentSecurityPolicy(true))],
    ['a policy that is already locked', lockPagePolicies(buildManifest(), pages, errorPageHtmls)],
  ])('refuses a manifest with %s', (_, unexpectedManifest) => {
    expect(() =>
      lockPagePolicies(unexpectedManifest as RoutesManifest, pages, errorPageHtmls),
    ).toThrow('routes-manifest.json');
  });
});
