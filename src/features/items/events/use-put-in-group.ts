import { useCallback, useState } from 'react';
import type AppError from '@/core/app-error';
import hidePopover, { showPopover } from '@/core/popover';
import toAppError from '@/core/to-app-error';
import findTaskGroups from '@/features/tasks/actions/find-task-groups';
import type TaskGroup from '@/features/tasks/entities/task-group';

const PUT_IN_GROUP_DIALOG_ID = 'put-in-group-dialog';

const usePutInGroup = (onPutInGroup: (taskGroupId: string) => Promise<boolean>) => {
  const [groupChoices, setGroupChoices] = useState<readonly TaskGroup[] | null>(null);
  const [groupsLoadError, setGroupsLoadError] = useState<AppError | null>(null);
  const [isPutting, setIsPutting] = useState(false);

  const handleLoadGroups = useCallback(async () => {
    setGroupChoices(null);
    setGroupsLoadError(null);
    try {
      const loadedGroups = await findTaskGroups();
      setGroupChoices(loadedGroups.filter((taskGroup) => !taskGroup.hidden));
    } catch (loadError) {
      setGroupsLoadError(toAppError(loadError));
    }
  }, []);

  const handleOpenPutInGroup = useCallback(() => {
    showPopover(PUT_IN_GROUP_DIALOG_ID);
    void handleLoadGroups();
  }, [handleLoadGroups]);

  const handleSubmitPutInGroup = useCallback(
    async (taskGroupId: string) => {
      setIsPutting(true);
      if (await onPutInGroup(taskGroupId)) hidePopover(PUT_IN_GROUP_DIALOG_ID);
      setIsPutting(false);
    },
    [onPutInGroup],
  );

  return {
    groupChoices,
    groupsLoadError,
    isPutting,
    handleOpenPutInGroup,
    handleLoadGroups,
    handleSubmitPutInGroup,
  };
};

export type PutInGroup = ReturnType<typeof usePutInGroup>;
export { PUT_IN_GROUP_DIALOG_ID };
export default usePutInGroup;
