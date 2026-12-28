import type AppError from '@/core/app-error';
import type { ScheduleRun } from '@/features/board/entities/card-schedule';

type ScheduleRunsPage = {
  runs: readonly ScheduleRun[];
  hasOlderRuns: boolean;
  isLoading: boolean;
  loadError: AppError | null;
};

export default ScheduleRunsPage;
