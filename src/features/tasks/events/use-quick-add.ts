import { useCallback, useRef, useState } from 'react';
import type AppError from '@/core/app-error';
import { announceTasksChanged } from '@/core/tasks-changed';
import toAppError from '@/core/to-app-error';
import addTask from '@/features/tasks/actions/add-task';
import findTaskGroups from '@/features/tasks/actions/find-task-groups';
import localStorageTaskViewSource from '@/features/tasks/data_sources/local_storage/task-view-source';
import { firstDueGroupId, shownTaskGroups } from '@/features/tasks/entities/group-sections';
import type TaskGroup from '@/features/tasks/entities/task-group';

const pickGroupId = (
  offeredGroups: readonly TaskGroup[],
  chosenGroupId: string | null,
): string | null => {
  const isOffered = (taskGroupId: string | null) =>
    offeredGroups.some((taskGroup) => taskGroup.id === taskGroupId);
  if (isOffered(chosenGroupId)) return chosenGroupId;
  const lastTaskGroupId = localStorageTaskViewSource.findLastTaskGroupId();
  if (isOffered(lastTaskGroupId)) return lastTaskGroupId;
  return firstDueGroupId(offeredGroups) ?? offeredGroups[0]?.id ?? null;
};

const useQuickAdd = () => {
  const [taskGroups, setTaskGroups] = useState<readonly TaskGroup[] | null>(null);
  const [groupsLoadError, setGroupsLoadError] = useState<AppError | null>(null);
  const [chosenGroupId, setChosenGroupId] = useState<string | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [addError, setAddError] = useState<AppError | null>(null);
  const [addedText, setAddedText] = useState('');
  const lastLoadIdRef = useRef(0);

  const handleLoadGroups = useCallback(async () => {
    lastLoadIdRef.current += 1;
    const loadId = lastLoadIdRef.current;
    setGroupsLoadError(null);
    try {
      const offeredGroups = shownTaskGroups(await findTaskGroups());
      if (loadId !== lastLoadIdRef.current) return;
      setTaskGroups(offeredGroups);
      setChosenGroupId((currentGroupId) => pickGroupId(offeredGroups, currentGroupId));
    } catch (loadError) {
      const groupsError = toAppError(loadError);
      if (loadId === lastLoadIdRef.current) setGroupsLoadError(groupsError);
    }
  }, []);

  const handleOpen = useCallback(() => {
    setAddError(null);
    setAddedText('');
    setChosenGroupId(null);
    void handleLoadGroups();
  }, [handleLoadGroups]);

  const handleAddTask = useCallback(
    async (enteredName: string): Promise<boolean> => {
      if (chosenGroupId === null || isAdding) return false;
      setIsAdding(true);
      setAddError(null);
      setAddedText('');
      try {
        const groupTasks = await addTask({
          taskGroupId: chosenGroupId,
          taskName: enteredName,
          parentTaskId: null,
        });
        setAddedText(`Added “${enteredName.trim()}” to ${groupTasks.group.name}.`);
        announceTasksChanged();
        return true;
      } catch (taskError) {
        setAddError(toAppError(taskError));
        return false;
      } finally {
        setIsAdding(false);
      }
    },
    [chosenGroupId, isAdding],
  );

  return {
    taskGroups,
    groupsLoadError,
    chosenGroupId,
    isAdding,
    addError,
    addedText,
    setChosenGroupId,
    handleOpen,
    handleLoadGroups,
    handleAddTask,
  };
};

export default useQuickAdd;
