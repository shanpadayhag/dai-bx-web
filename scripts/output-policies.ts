import { hashInlineScripts, type PrerenderedPage } from './page-policies.ts';

export type OutputRoute = {
  src?: string;
  handle?: string;
  headers?: Record<string, string>;
  continue?: boolean;
};

const readScriptSources = (outputRoute: OutputRoute): string[] | null => {
  const policy = Object.entries(outputRoute.headers ?? {}).find(
    ([headerName]) => headerName.toLowerCase() === 'content-security-policy',
  )?.[1];
  const scriptDirective = policy
    ?.split(';')
    .map((directive) => directive.trim().split(/\s+/))
    .find(([directiveName]) => directiveName === 'script-src');
  return scriptDirective?.slice(1) ?? null;
};

const findPageProblem = (
  policyRules: Array<{ pattern: RegExp; scriptSources: string[] }>,
  { path, html }: PrerenderedPage,
): string | null => {
  const winningRule = policyRules.findLast((policyRule) => policyRule.pattern.test(path));
  if (!winningRule) return `${path} has no script policy`;
  if (html === null) return `${path} has no prerendered HTML`;
  const blockedScriptCount = hashInlineScripts(html).filter(
    (scriptHash) => !winningRule.scriptSources.includes(scriptHash),
  ).length;
  return blockedScriptCount > 0
    ? `${path} blocks ${blockedScriptCount} of its own inline scripts`
    : null;
};

export const findOutputPolicyProblems = (
  outputRoutes: OutputRoute[],
  pages: PrerenderedPage[],
): string[] => {
  if (pages.length === 0) return ['no pages were found'];

  const policyRules = outputRoutes.flatMap((outputRoute) => {
    const scriptSources = readScriptSources(outputRoute);
    return outputRoute.src && scriptSources
      ? [{ source: outputRoute.src, pattern: new RegExp(outputRoute.src, 'i'), scriptSources }]
      : [];
  });
  const looseRuleProblems = policyRules
    .filter((policyRule) => policyRule.scriptSources.includes("'unsafe-inline'"))
    .map((policyRule) => `${policyRule.source} allows any inline script`);
  const pageProblems = pages
    .map((page) => findPageProblem(policyRules, page))
    .filter((problem) => problem !== null);

  return [...looseRuleProblems, ...pageProblems];
};
