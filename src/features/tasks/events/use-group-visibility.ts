import { useCallback, useRef, type Dispatch, type SetStateAction } from 'react';
import { toast } from 'sonner';
import reportAppError from '@/core/report-app-error';
import hideTaskGroup from '@/features/tasks/actions/hide-task-group';
import showTaskGroup from '@/features/tasks/actions/show-task-group';
import { firstDueGroupId } from '@/features/tasks/entities/group-sections';
import type TaskGroup from '@/features/tasks/entities/task-group';

type GroupVisibilityParams = {
  taskGroups: readonly TaskGroup[] | null;
  selectedTaskGroupId: TaskGroup['id'] | null;
  setTaskGroups: Dispatch<SetStateAction<readonly TaskGroup[] | null>>;
  onOpenGroup: (taskGroupId: TaskGroup['id'] | null) => void;
};

const useGroupVisibility = ({
  taskGroups,
  selectedTaskGroupId,
  setTaskGroups,
  onOpenGroup,
}: GroupVisibilityParams) => {
  const lastRequestsRef = useRef(new Map<TaskGroup['id'], Promise<void>>());

  const markHidden = useCallback(
    (taskGroupId: TaskGroup['id'], hidden: boolean) =>
      setTaskGroups(
        (currentTaskGroups) =>
          currentTaskGroups?.map((taskGroup) =>
            taskGroup.id === taskGroupId ? { ...taskGroup, hidden } : taskGroup,
          ) ?? null,
      ),
    [setTaskGroups],
  );

  const saveHidden = useCallback(
    (taskGroupId: TaskGroup['id'], hidden: boolean) => {
      markHidden(taskGroupId, hidden);
      const earlierRequest = lastRequestsRef.current.get(taskGroupId) ?? Promise.resolve();
      const request = earlierRequest.then(async () => {
        try {
          await (hidden ? hideTaskGroup(taskGroupId) : showTaskGroup(taskGroupId));
        } catch (saveError) {
          if (lastRequestsRef.current.get(taskGroupId) === request) {
            markHidden(taskGroupId, !hidden);
          }
          reportAppError(saveError);
        }
      });
      lastRequestsRef.current.set(taskGroupId, request);
    },
    [markHidden],
  );

  const handleShowGroup = useCallback(
    (taskGroupId: TaskGroup['id']) => saveHidden(taskGroupId, false),
    [saveHidden],
  );

  const handleHideGroup = useCallback(
    (taskGroupId: TaskGroup['id']) => {
      const hiddenGroup = taskGroups?.find((taskGroup) => taskGroup.id === taskGroupId);
      if (hiddenGroup === undefined) return;
      const wasOpen = taskGroupId === selectedTaskGroupId;
      saveHidden(taskGroupId, true);
      if (wasOpen) {
        onOpenGroup(
          firstDueGroupId((taskGroups ?? []).filter((taskGroup) => taskGroup.id !== taskGroupId)),
        );
      }
      toast(`“${hiddenGroup.name}” is hidden`, {
        action: {
          label: 'Undo',
          onClick: () => {
            saveHidden(taskGroupId, false);
            if (wasOpen) onOpenGroup(taskGroupId);
          },
        },
      });
    },
    [onOpenGroup, saveHidden, selectedTaskGroupId, taskGroups],
  );

  return { handleHideGroup, handleShowGroup };
};

export default useGroupVisibility;
