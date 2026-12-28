import backendTaskSource from '@/features/tasks/data_sources/backend/task-source';
import type { GroupTasks } from '@/features/tasks/entities/group-tasks';
import type TaskFieldChanges from '@/features/tasks/entities/task-field-changes';

type UpdateTaskParams = {
  taskId: string;
  taskChanges: TaskFieldChanges;
  renameEvents?: boolean;
};

const updateTask = ({ taskId, taskChanges, renameEvents }: UpdateTaskParams): Promise<GroupTasks> =>
  backendTaskSource.update(taskId, {
    ...taskChanges,
    ...(renameEvents === undefined ? {} : { renameEvents }),
  });

export default updateTask;
