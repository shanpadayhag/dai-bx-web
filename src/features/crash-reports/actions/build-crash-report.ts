import appConfig from '@/core/config/app-config';
import type CrashReport from '@/features/crash-reports/entities/crash-report';
import type { ScriptPosition } from '@/features/crash-reports/entities/crash-report';
import { MOST_FRAMES_PER_REPORT } from '@/features/crash-reports/entities/crash-report-limits';

type BuildCrashReportParams = {
  caughtError: unknown;
  pagePath: string;
  siteOrigin: string;
};

const APP_PAGES: ReadonlySet<string> = new Set([
  '/activity',
  '/board',
  '/calendar',
  '/settings',
  '/tasks',
  '/today',
]);
const SCRIPT_POSITION_PATTERN =
  /(https?:\/\/[^\s/()@]+)(\/_next\/static\/chunks\/[\w.~-]+\.js)(?:\?[^\s:)]*)?:(\d+):(\d+)/g;

const readScriptPositions = (stackText: string, siteOrigin: string): ScriptPosition[] =>
  [...stackText.matchAll(SCRIPT_POSITION_PATTERN)]
    .filter(([, scriptOrigin]) => scriptOrigin === siteOrigin)
    .slice(0, MOST_FRAMES_PER_REPORT)
    .map(([, , file = '', line, column]) => ({
      file,
      line: Number(line),
      column: Number(column),
    }));

const buildCrashReport = ({
  caughtError,
  pagePath,
  siteOrigin,
}: BuildCrashReportParams): CrashReport | null => {
  if (!(caughtError instanceof Error) || !APP_PAGES.has(pagePath)) return null;
  const frames = readScriptPositions(caughtError.stack ?? '', siteOrigin);
  if (frames.length === 0) return null;
  return { kind: caughtError.name, page: pagePath, version: appConfig.version, frames };
};

export default buildCrashReport;
