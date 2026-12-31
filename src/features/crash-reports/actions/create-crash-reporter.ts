import { SignedOutError } from '@/core/api/api-error';
import buildCrashReport from '@/features/crash-reports/actions/build-crash-report';
import backendCrashReportSource from '@/features/crash-reports/data_sources/backend/crash-report-source';
import { MOST_REPORTS_PER_PAGE_LOAD } from '@/features/crash-reports/entities/crash-report-limits';

const createCrashReporter = () => {
  const sentReportTexts = new Set<string>();

  return async (caughtError: unknown): Promise<void> => {
    if (caughtError instanceof SignedOutError) return;
    const crashReport = buildCrashReport({
      caughtError,
      pagePath: window.location.pathname,
      siteOrigin: window.location.origin,
    });
    if (crashReport === null) return;
    const reportText = JSON.stringify(crashReport);
    if (sentReportTexts.has(reportText) || sentReportTexts.size >= MOST_REPORTS_PER_PAGE_LOAD) {
      return;
    }
    sentReportTexts.add(reportText);
    await backendCrashReportSource.send(crashReport).catch(() => undefined);
  };
};

export default createCrashReporter;
