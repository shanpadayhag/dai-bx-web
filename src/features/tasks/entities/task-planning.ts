import { formatClockRange, formatClockTime } from '@/core/clock-time';
import { addCalendarDays, calendarDateTitle } from '@/core/zoned-time';
import { formatEstimate } from '@/features/tasks/entities/estimate';

export type TaskPriority = 'high' | 'normal' | 'low';

export type TaskDue = {
  date: string;
  time: string | null;
};

export type PlanBetween = {
  start: string;
  end: string;
};

export type TaskPlanning = {
  priority: TaskPriority;
  due: TaskDue | null;
  planBetween: PlanBetween | null;
};

export const NO_TASK_PLANNING: TaskPlanning = { priority: 'normal', due: null, planBetween: null };

export const TASK_PRIORITY_LABELS: Record<TaskPriority, string> = {
  high: 'High',
  normal: 'Normal',
  low: 'Low',
};

export const TASK_PRIORITIES: readonly TaskPriority[] = ['high', 'normal', 'low'];

export const formatDueDay = (dueDate: string, todayDate: string): string => {
  if (dueDate === todayDate) return 'Today';
  if (dueDate === addCalendarDays(todayDate, 1)) return 'Tomorrow';
  return calendarDateTitle(dueDate, { weekday: 'short', day: 'numeric', month: 'short' });
};

export const formatDue = (due: TaskDue, todayDate: string): string => {
  const dueDay = formatDueDay(due.date, todayDate);
  return due.time === null ? dueDay : `${dueDay} ${formatClockTime(due.time)}`;
};

export const isDuePast = (due: TaskDue, currentWallClock: string): boolean =>
  `${due.date}T${due.time ?? '24:00'}` <= currentWallClock;

export const formatPlanBetween = (planBetween: PlanBetween): string =>
  formatClockRange(planBetween.start, planBetween.end);

export const describePlanning = ({
  estimateMinutes,
  priority,
  planBetween,
}: Omit<TaskPlanning, 'due'> & { estimateMinutes: number | null }): string => {
  const setParts = [
    ...(estimateMinutes === null ? [] : [formatEstimate(estimateMinutes)]),
    ...(priority === 'normal' ? [] : [`${TASK_PRIORITY_LABELS[priority]} priority`]),
    ...(planBetween === null ? [] : [formatPlanBetween(planBetween)]),
  ];
  return setParts.length === 0 ? 'Nothing set' : setParts.join(' · ');
};
