import { useCallback, useState } from 'react';
import type AppError from '@/core/app-error';
import reportAppError from '@/core/report-app-error';
import toAppError from '@/core/to-app-error';
import findGroupTasks from '@/features/tasks/actions/find-group-tasks';
import updateTask from '@/features/tasks/actions/update-task';
import type { GroupTasks } from '@/features/tasks/entities/group-tasks';
import type TaskFieldChanges from '@/features/tasks/entities/task-field-changes';
import type TaskRecord from '@/features/tasks/entities/task-record';

type ItemPlanningParams = {
  taskId: string | null;
  groupId: string | null;
  onItemChanged: () => void;
};

const taskIn = (groupTasks: GroupTasks, taskId: string) =>
  groupTasks.tasks.find((taskRecord) => taskRecord.id === taskId) ?? null;

const useItemPlanning = ({ taskId, groupId, onItemChanged }: ItemPlanningParams) => {
  const [loadedTask, setLoadedTask] = useState<TaskRecord | null>(null);
  const [planningLoadError, setPlanningLoadError] = useState<AppError | null>(null);
  const planningTask = loadedTask?.id === taskId ? loadedTask : null;

  const handleLoadPlanning = useCallback(async () => {
    if (taskId === null || groupId === null) return;
    setPlanningLoadError(null);
    try {
      setLoadedTask(taskIn(await findGroupTasks(groupId), taskId));
    } catch (loadError) {
      setPlanningLoadError(toAppError(loadError));
    }
  }, [groupId, taskId]);

  const handleSavePlanning = useCallback(
    async (taskChanges: TaskFieldChanges) => {
      if (planningTask === null) return;
      setLoadedTask({ ...planningTask, ...taskChanges });
      try {
        const answeredTasks = await updateTask({ taskId: planningTask.id, taskChanges });
        setLoadedTask(taskIn(answeredTasks, planningTask.id));
        onItemChanged();
      } catch (saveError) {
        setLoadedTask(planningTask);
        reportAppError(saveError);
      }
    },
    [onItemChanged, planningTask],
  );

  return { planningTask, planningLoadError, handleLoadPlanning, handleSavePlanning };
};

export default useItemPlanning;
