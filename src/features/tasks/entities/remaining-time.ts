import type TaskRecord from '@/features/tasks/entities/task-record';

type EstimatedTask = Pick<TaskRecord, 'id' | 'parentId' | 'isDone' | 'estimateMinutes'>;

const sumOfKnown = (minuteCounts: readonly (number | null)[]): number | null => {
  const knownMinutes = minuteCounts.filter((minutes): minutes is number => minutes !== null);
  return knownMinutes.length === 0
    ? null
    : knownMinutes.reduce((minuteTotal, minutes) => minuteTotal + minutes, 0);
};

export const remainingMinutes = (tasks: readonly EstimatedTask[]): number | null => {
  const openChildrenByParentId = new Map<string | null, EstimatedTask[]>();
  for (const task of tasks) {
    if (task.isDone) continue;
    const openSiblings = openChildrenByParentId.get(task.parentId) ?? [];
    openSiblings.push(task);
    openChildrenByParentId.set(task.parentId, openSiblings);
  }
  const minutesOf = (task: EstimatedTask): number | null =>
    task.estimateMinutes ?? sumOfKnown((openChildrenByParentId.get(task.id) ?? []).map(minutesOf));
  return sumOfKnown((openChildrenByParentId.get(null) ?? []).map(minutesOf));
};
