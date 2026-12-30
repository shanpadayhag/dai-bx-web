import { expect, test } from 'vitest';
import { findOutputPolicyProblems, type OutputRoute } from './output-policies.ts';
import { hashInlineScripts } from './page-policies.ts';

const tasksHtml = '<script>tasks()</script>';
const tasksHash = hashInlineScripts(tasksHtml)[0];
const pages = [{ path: '/tasks', html: tasksHtml }];

const policyRoute = (src: string, scriptSources: string): OutputRoute => ({
  src,
  headers: { 'Content-Security-Policy': `default-src 'self'; script-src ${scriptSources}` },
  continue: true,
});

const everyPageRoute = policyRoute('^(?:/(.*))?$', "'self'");
const tasksRoute = policyRoute('^/tasks(?:/)?$', `'self' ${tasksHash}`);

test('accepts an output where each page allows exactly its own scripts', () => {
  expect(findOutputPolicyProblems([everyPageRoute, tasksRoute], pages)).toEqual([]);
});

test('notices a page whose own policy was dropped', () => {
  expect(findOutputPolicyProblems([everyPageRoute], pages)).toEqual([
    '/tasks blocks 1 of its own inline scripts',
  ]);
});

test('notices a page with no policy at all', () => {
  expect(findOutputPolicyProblems([], pages)).toEqual(['/tasks has no script policy']);
});

test('notices any rule that allows every inline script', () => {
  const looseRoute = policyRoute('^/other$', "'self' 'unsafe-inline'");

  expect(findOutputPolicyProblems([looseRoute, everyPageRoute, tasksRoute], pages)).toEqual([
    '^/other$ allows any inline script',
  ]);
});

test('lets a later rule win, as Vercel does', () => {
  expect(findOutputPolicyProblems([tasksRoute, everyPageRoute], pages)).toEqual([
    '/tasks blocks 1 of its own inline scripts',
  ]);
});

test('refuses to pass when there are no pages to check', () => {
  expect(findOutputPolicyProblems([everyPageRoute], [])).toEqual(['no pages were found']);
});
