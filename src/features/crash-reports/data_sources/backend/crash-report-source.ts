import apiClient from '@/core/api/api-client';
import UnauthorizedHandling from '@/core/api/unauthorized-handling';
import type CrashReport from '@/features/crash-reports/entities/crash-report';

const backendCrashReportSource = {
  send: (crashReport: CrashReport) =>
    apiClient.post<undefined>('/client-errors', crashReport, {
      unauthorizedHandling: UnauthorizedHandling.RenewOrReport,
    }),
};

export default backendCrashReportSource;
