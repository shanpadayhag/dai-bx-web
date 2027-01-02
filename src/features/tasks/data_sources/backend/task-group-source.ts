import apiClient from '@/core/api/api-client';
import type { GroupTasks } from '@/features/tasks/entities/group-tasks';
import type { GroupShows, GroupUnchecks } from '@/features/tasks/entities/group-schedule';
import type TaskGroup from '@/features/tasks/entities/task-group';

export type TaskGroupDraft = {
  name: string;
  shows: GroupShows | null;
  unchecks: GroupUnchecks | null;
};

export type PlainImportTask = {
  taskName: string;
  cardTitle: string;
  reason: 'task' | 'group' | 'taken';
};

type ImportPreviewAnswer = {
  plainTasks: PlainImportTask[];
};

type DeletedAnswer = {
  status: 'deleted';
};

const backendTaskGroupSource = {
  findAll: () => apiClient.get<TaskGroup[]>('/task-groups'),
  create: (taskGroupDraft: TaskGroupDraft) =>
    apiClient.post<TaskGroup>('/task-groups', taskGroupDraft),
  update: (taskGroupId: TaskGroup['id'], taskGroupDraft: TaskGroupDraft) =>
    apiClient.patch<TaskGroup>(`/task-groups/${taskGroupId}`, taskGroupDraft),
  hide: (taskGroupId: TaskGroup['id']) =>
    apiClient.post<TaskGroup>(`/task-groups/${taskGroupId}/hide`),
  show: (taskGroupId: TaskGroup['id']) =>
    apiClient.post<TaskGroup>(`/task-groups/${taskGroupId}/show`),
  delete: (taskGroupId: TaskGroup['id']) =>
    apiClient.delete<DeletedAnswer>(`/task-groups/${taskGroupId}`),
  previewImport: (importFile: unknown) =>
    apiClient.post<ImportPreviewAnswer>('/task-groups/import/preview', importFile),
  importFile: (importFile: unknown) =>
    apiClient.post<GroupTasks>('/task-groups/import', importFile),
};

export default backendTaskGroupSource;
