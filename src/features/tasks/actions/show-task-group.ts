import backendTaskGroupSource from '@/features/tasks/data_sources/backend/task-group-source';
import type TaskGroup from '@/features/tasks/entities/task-group';

const showTaskGroup = (taskGroupId: TaskGroup['id']): Promise<TaskGroup> =>
  backendTaskGroupSource.show(taskGroupId);

export default showTaskGroup;
