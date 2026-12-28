import AppError from '@/core/app-error';
import { parseEstimate } from '@/features/tasks/entities/estimate';
import type { PlanBetween } from '@/features/tasks/entities/task-planning';
import type TaskRecord from '@/features/tasks/entities/task-record';

type TaskFieldChanges = Partial<
  Pick<TaskRecord, 'name' | 'estimateMinutes' | 'priority' | 'due' | 'planBetween'>
>;

export const readEstimateMinutes = (estimateText: string): number | null => {
  const estimateParse = parseEstimate(estimateText);
  if (estimateParse.kind === 'invalid') {
    throw new AppError('Check the estimate', 'Write it like 45m, 2h or 1h 30m, up to 24h.');
  }
  return estimateParse.kind === 'minutes' ? estimateParse.minutes : null;
};

export const readPlanBetween = (start: string, end: string): PlanBetween => {
  if (start === end) {
    throw new AppError('Check the window', 'Plan between starts and ends at different times.');
  }
  return { start, end };
};

export default TaskFieldChanges;
