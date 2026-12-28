import type TaskRecord from '@/features/tasks/entities/task-record';

export const openTaskRecords = (
  taskRecords: readonly TaskRecord[],
  recentlyTickedIds: ReadonlySet<string>,
): TaskRecord[] => {
  const parentIdById = new Map(taskRecords.map(({ id, parentId }) => [id, parentId]));
  const keptIds = new Set<string>();
  for (const taskRecord of taskRecords) {
    if (taskRecord.isDone && !recentlyTickedIds.has(taskRecord.id)) continue;
    let keptId: string | null = taskRecord.id;
    while (keptId !== null && !keptIds.has(keptId)) {
      keptIds.add(keptId);
      keptId = parentIdById.get(keptId) ?? null;
    }
  }
  return taskRecords.filter((taskRecord) => keptIds.has(taskRecord.id));
};
