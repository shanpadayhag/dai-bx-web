import backendTaskGroupSource, {
  type PlainImportTask,
} from '@/features/tasks/data_sources/backend/task-group-source';

const previewGroupImport = async (importFile: unknown): Promise<PlainImportTask[]> => {
  const { plainTasks } = await backendTaskGroupSource.previewImport(importFile);
  return plainTasks;
};

export default previewGroupImport;
