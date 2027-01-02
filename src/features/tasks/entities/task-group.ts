import type TaskCard from '@/features/tasks/entities/task-card';
import type { TaskDue } from '@/features/tasks/entities/task-planning';
import type { GroupSchedule } from '@/features/tasks/entities/group-schedule';

export type GroupCard = Omit<TaskCard, 'title'> & { due: TaskDue | null };

type TaskGroup = GroupSchedule & {
  id: string;
  name: string;
  openTaskCount: number;
  taskCount: number;
  hidden: boolean;
  card: GroupCard | null;
};

export default TaskGroup;
