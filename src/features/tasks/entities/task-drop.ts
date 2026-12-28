import { collectSubtreeIds } from '@/features/tasks/entities/task-record-changes';
import type TaskRecord from '@/features/tasks/entities/task-record';

export type DropPlacement = 'above' | 'below';

export type TaskDrop = {
  parentId: string | null;
  position: number;
};

type TaskDropParams = {
  taskRecords: readonly TaskRecord[];
  draggedTaskId: string;
  targetTaskId: string;
  placement: DropPlacement;
  isTargetExpanded: boolean;
};

export const placeOfDrop = ({
  taskRecords,
  draggedTaskId,
  targetTaskId,
  placement,
  isTargetExpanded,
}: TaskDropParams): TaskDrop | null => {
  const targetRecord = taskRecords.find((taskRecord) => taskRecord.id === targetTaskId);
  if (targetRecord === undefined) return null;
  if (collectSubtreeIds(taskRecords, draggedTaskId).has(targetTaskId)) return null;
  if (placement === 'below' && isTargetExpanded) return { parentId: targetTaskId, position: 0 };
  const siblingIds = taskRecords
    .filter(
      (taskRecord) =>
        taskRecord.parentId === targetRecord.parentId && taskRecord.id !== draggedTaskId,
    )
    .sort((firstTask, secondTask) => firstTask.position - secondTask.position)
    .map((taskRecord) => taskRecord.id);
  return {
    parentId: targetRecord.parentId,
    position: siblingIds.indexOf(targetTaskId) + (placement === 'below' ? 1 : 0),
  };
};
