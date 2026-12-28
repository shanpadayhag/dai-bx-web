import type TaskGroup from '@/features/tasks/entities/task-group';

export type GroupSections = {
  dueGroups: TaskGroup[];
  notDueGroups: TaskGroup[];
  hiddenGroups: TaskGroup[];
};

export const groupSections = (taskGroups: readonly TaskGroup[]): GroupSections => {
  const sections: GroupSections = { dueGroups: [], notDueGroups: [], hiddenGroups: [] };
  for (const taskGroup of taskGroups) {
    if (taskGroup.hidden) sections.hiddenGroups.push(taskGroup);
    else if (taskGroup.timetable.dueNow) sections.dueGroups.push(taskGroup);
    else sections.notDueGroups.push(taskGroup);
  }
  return sections;
};

export const shownTaskGroups = (taskGroups: readonly TaskGroup[]): TaskGroup[] =>
  taskGroups.filter((taskGroup) => !taskGroup.hidden);

export const firstDueGroupId = (taskGroups: readonly TaskGroup[]): TaskGroup['id'] | null =>
  groupSections(taskGroups).dueGroups[0]?.id ?? null;
