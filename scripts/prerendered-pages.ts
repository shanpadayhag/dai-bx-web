import { existsSync, readFileSync } from 'node:fs';
import type { PrerenderedPage } from './page-policies.ts';

const BUILD_FOLDER = new URL('../.next/', import.meta.url);
const ERROR_PAGE_FILES = [
  'server/app/_not-found.html',
  'server/app/_global-error.html',
  'server/pages/404.html',
  'server/pages/500.html',
];

type PrerenderManifest = { routes: Record<string, { srcRoute: string | null }> };

export const ROUTES_MANIFEST_FILE = new URL('routes-manifest.json', BUILD_FOLDER);

export const readBuildJson = <Contents>(file: URL): Contents =>
  JSON.parse(readFileSync(file, 'utf8')) as Contents;

const readPageHtml = (pagePath: string): string | null => {
  const htmlFile = new URL(
    `server/app/${pagePath === '/' ? 'index' : pagePath.slice(1)}.html`,
    BUILD_FOLDER,
  );
  return existsSync(htmlFile) ? readFileSync(htmlFile, 'utf8') : null;
};

export const readPrerenderedPages = (): PrerenderedPage[] => {
  const routesByFile = readBuildJson<Record<string, string>>(
    new URL('app-path-routes-manifest.json', BUILD_FOLDER),
  );
  const prerenderManifest = readBuildJson<PrerenderManifest>(
    new URL('prerender-manifest.json', BUILD_FOLDER),
  );
  const pathsByRoute = Map.groupBy(
    Object.entries(prerenderManifest.routes),
    ([pagePath, prerenderedRoute]) => prerenderedRoute.srcRoute ?? pagePath,
  );

  return Object.entries(routesByFile)
    .filter(([file, route]) => file.endsWith('/page') && !route.startsWith('/_'))
    .flatMap(([, route]) => pathsByRoute.get(route)?.map(([pagePath]) => pagePath) ?? [route])
    .map((pagePath) => ({ path: pagePath, html: readPageHtml(pagePath) }));
};

export const readErrorPageHtmls = (): string[] =>
  ERROR_PAGE_FILES.map((errorPageFile) =>
    readFileSync(new URL(errorPageFile, BUILD_FOLDER), 'utf8'),
  );
