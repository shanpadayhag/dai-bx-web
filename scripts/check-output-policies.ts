import { findOutputPolicyProblems, type OutputRoute } from './output-policies.ts';
import { readBuildJson, readPrerenderedPages } from './prerendered-pages.ts';

const OUTPUT_CONFIG_FILE = new URL('../.vercel/output/config.json', import.meta.url);

const pages = readPrerenderedPages();
const { routes } = readBuildJson<{ routes: OutputRoute[] }>(OUTPUT_CONFIG_FILE);
const problems = findOutputPolicyProblems(routes, pages);

for (const problem of problems) console.error(problem);
if (problems.length > 0) process.exitCode = 1;
else console.log(`Vercel will serve ${pages.length} pages, each with its own script policy.`);
