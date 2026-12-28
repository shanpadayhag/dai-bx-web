import backendTaskSource from '@/features/tasks/data_sources/backend/task-source';
import type { GroupTasks } from '@/features/tasks/entities/group-tasks';

type DeleteTaskParams = {
  taskId: string;
  outlivesPage: boolean;
};

const deleteTask = ({ taskId, outlivesPage }: DeleteTaskParams): Promise<GroupTasks> =>
  backendTaskSource.delete(taskId, outlivesPage);

export default deleteTask;
