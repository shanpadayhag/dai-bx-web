import { writeFileSync } from 'node:fs';
import { lockPagePolicies, type RoutesManifest } from './page-policies.ts';
import {
  readBuildJson,
  readErrorPageHtmls,
  readPrerenderedPages,
  ROUTES_MANIFEST_FILE,
} from './prerendered-pages.ts';

const pages = readPrerenderedPages();
const lockedManifest = lockPagePolicies(
  readBuildJson<RoutesManifest>(ROUTES_MANIFEST_FILE),
  pages,
  readErrorPageHtmls(),
);

writeFileSync(ROUTES_MANIFEST_FILE, JSON.stringify(lockedManifest));
console.log(`Locked the script policy of ${pages.length} pages.`);
