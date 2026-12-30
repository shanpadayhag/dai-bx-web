import { createHash } from 'node:crypto';

export const EVERY_PAGE_SOURCE = '/:path*';

const POLICY_HEADER_NAME = 'Content-Security-Policy';
const STRICT_SCRIPT_DIRECTIVE = "script-src 'self'";
const SUPPORTED_MANIFEST_VERSION = 3;
const LONGEST_POLICY_BYTES = 4096;
const SCRIPT_PATTERN =
  /<script\b((?:[^>"']|"[^"]*"|'[^']*')*)>([\s\S]*?)<\/script(?:[\s/][^>]*)?>/gi;
const SOURCE_ATTRIBUTE_PATTERN = /(?:^|\s)src\s*=/i;
const PLAIN_PATH_PATTERN = /^\/[\w/-]*$/;

type Header = { key: string; value: string };

export type HeaderRule = { source: string; headers: Header[]; regex: string };

export type RoutesManifest = {
  version: number;
  headers: HeaderRule[];
  [manifestKey: string]: unknown;
};

export type PrerenderedPage = { path: string; html: string | null };

export const hashInlineScripts = (pageHtml: string): string[] => {
  const scriptHashes = new Set<string>();
  for (const [, attributes = '', scriptText = ''] of pageHtml.matchAll(SCRIPT_PATTERN)) {
    if (SOURCE_ATTRIBUTE_PATTERN.test(attributes)) continue;
    const parsedScriptText = scriptText.replace(/\r\n?/g, '\n');
    const digest = createHash('sha256').update(parsedScriptText).digest('base64');
    scriptHashes.add(`'sha256-${digest}'`);
  }
  return [...scriptHashes];
};

const readStrictPolicy = (routesManifest: RoutesManifest): string => {
  if (
    routesManifest.version !== SUPPORTED_MANIFEST_VERSION ||
    !Array.isArray(routesManifest.headers)
  ) {
    throw new Error('routes-manifest.json has a shape this script does not know');
  }
  const everyPagePolicies = routesManifest.headers
    .filter((headerRule) => headerRule.source === EVERY_PAGE_SOURCE)
    .flatMap((headerRule) => headerRule.headers)
    .filter((header) => header.key === POLICY_HEADER_NAME);
  const [strictPolicy] = everyPagePolicies;
  if (!strictPolicy || everyPagePolicies.length !== 1) {
    throw new Error('routes-manifest.json should have one policy for every page');
  }
  if (!strictPolicy.value.split('; ').includes(STRICT_SCRIPT_DIRECTIVE)) {
    throw new Error("routes-manifest.json should start from script-src 'self' alone");
  }
  return strictPolicy.value;
};

const allowScripts = (strictPolicy: string, scriptHashes: Iterable<string>, pagePath: string) => {
  const pagePolicy = strictPolicy.replace(
    STRICT_SCRIPT_DIRECTIVE,
    [STRICT_SCRIPT_DIRECTIVE, ...scriptHashes].join(' '),
  );
  const policyBytes = Buffer.byteLength(pagePolicy);
  if (policyBytes > LONGEST_POLICY_BYTES) {
    throw new Error(
      `${pagePath} needs a policy of ${policyBytes} bytes, over ${LONGEST_POLICY_BYTES}`,
    );
  }
  return pagePolicy;
};

const matchOnly = (pagePath: string): string => {
  if (!PLAIN_PATH_PATTERN.test(pagePath)) {
    throw new Error(`${pagePath} has characters a header rule would read as a pattern`);
  }
  return `^${pagePath}(?:/)?$`;
};

export const lockPagePolicies = (
  routesManifest: RoutesManifest,
  pages: PrerenderedPage[],
  errorPageHtmls: string[],
): RoutesManifest => {
  const strictPolicy = readStrictPolicy(routesManifest);
  const errorPageHashes = errorPageHtmls.flatMap(hashInlineScripts);

  const buildPageRule = ({ path, html }: PrerenderedPage): HeaderRule => {
    if (html === null) throw new Error(`${path} has no prerendered HTML`);
    const scriptHashes = new Set([...hashInlineScripts(html), ...errorPageHashes]);
    return {
      source: path,
      headers: [{ key: POLICY_HEADER_NAME, value: allowScripts(strictPolicy, scriptHashes, path) }],
      regex: matchOnly(path),
    };
  };

  const everyPagePolicy = allowScripts(
    strictPolicy,
    new Set(errorPageHashes),
    'the rule for every page',
  );
  const sharedRules = routesManifest.headers.map((headerRule) =>
    headerRule.source === EVERY_PAGE_SOURCE
      ? {
          ...headerRule,
          headers: headerRule.headers.map((header) =>
            header.key === POLICY_HEADER_NAME ? { ...header, value: everyPagePolicy } : header,
          ),
        }
      : headerRule,
  );

  return { ...routesManifest, headers: [...sharedRules, ...pages.map(buildPageRule)] };
};
