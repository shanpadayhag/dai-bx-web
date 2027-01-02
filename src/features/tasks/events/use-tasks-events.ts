import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, type FormEvent } from 'react';
import { ApiError } from '@/core/api/api-error';
import AppError from '@/core/app-error';
import { announceBoardChanged } from '@/core/board-changed';
import readFormText, { readFormRepeatRule } from '@/core/form-text';
import hidePopover, { showPopover } from '@/core/popover';
import { trackedEventCountOf, type RenameEventsAnswer } from '@/core/rename-events';
import reportAppError from '@/core/report-app-error';
import toAppError from '@/core/to-app-error';
import reportMissingItem from '@/core/report-missing-item';
import useAfterPress from '@/core/use-after-press';
import DeleteUndone from '@/features/tasks/entities/delete-undone';
import addTask from '@/features/tasks/actions/add-task';
import createTaskGroup, { type GroupFormEntry } from '@/features/tasks/actions/create-task-group';
import takeCardOffBoard from '@/features/board/actions/take-card-off-board';
import deleteTask from '@/features/tasks/actions/delete-task';
import deleteTaskGroup from '@/features/tasks/actions/delete-task-group';
import findGroupTasks from '@/features/tasks/actions/find-group-tasks';
import findTaskGroups from '@/features/tasks/actions/find-task-groups';
import importGroup from '@/features/tasks/actions/import-group';
import moveTask from '@/features/tasks/actions/move-task';
import previewGroupImport from '@/features/tasks/actions/preview-group-import';
import setTaskDone from '@/features/tasks/actions/set-task-done';
import updateTask from '@/features/tasks/actions/update-task';
import updateTaskGroup from '@/features/tasks/actions/update-task-group';
import localStorageTaskViewSource, {
  type TaskView,
} from '@/features/tasks/data_sources/local_storage/task-view-source';
import {
  readGroupImport,
  type GroupImportReading,
} from '@/features/tasks/entities/group-import-preview';
import { ALWAYS_DUE_TIMETABLE } from '@/features/tasks/entities/group-schedule';
import { firstDueGroupId } from '@/features/tasks/entities/group-sections';
import type {
  AffectedGroup,
  GroupTasks,
  MovedGroupTasks,
} from '@/features/tasks/entities/group-tasks';
import { buildMoveTargets } from '@/features/tasks/entities/move-target';
import {
  confirmWrite,
  failWrite,
  startOptimisticGroupTasks,
  startWrite,
  visibleGroupTasks,
} from '@/features/tasks/entities/optimistic-group-tasks';
import type TaskGroup from '@/features/tasks/entities/task-group';
import { placeOfDrop, type DropPlacement } from '@/features/tasks/entities/task-drop';
import type TaskFieldChanges from '@/features/tasks/entities/task-field-changes';
import { readEstimateMinutes, readPlanBetween } from '@/features/tasks/entities/task-field-changes';
import type { TaskPlanning } from '@/features/tasks/entities/task-planning';
import type TaskRecord from '@/features/tasks/entities/task-record';
import {
  collectSubtreeIds,
  type LocalTaskChange,
} from '@/features/tasks/entities/task-record-changes';
import useGroupVisibility from '@/features/tasks/events/use-group-visibility';
import usePendingDeletes from '@/features/tasks/events/use-pending-deletes';
import useRecentTicks from '@/features/tasks/events/use-recent-ticks';
import { useTracking } from '@/features/tracking/states/tracking-context';
import type useTasksStates from '@/features/tasks/states/use-tasks-states';

export const NEW_GROUP_DIALOG_ID = 'new-group-dialog';
export const GROUP_SETTINGS_DIALOG_ID = 'group-settings-dialog';
export const DELETE_GROUP_DIALOG_ID = 'delete-group-dialog';
export const GROUP_ACTIONS_MENU_ID = 'group-actions-menu';
export const TASK_ACTIONS_MENU_ID = 'task-actions-menu';
export const MOVE_TASK_DIALOG_ID = 'move-task-dialog';
export const IMPORT_GROUP_DIALOG_ID = 'import-group-dialog';
export const RENAME_TASK_EVENTS_DIALOG_ID = 'rename-task-events-dialog';
const MAX_IMPORT_FILE_BYTES = 1024 * 1024;
const TASKS_PATH = '/tasks';
const GROUP_QUERY_NAME = 'group';
const TASK_QUERY_NAME = 'task';
const PENDING_TASK_ID_PREFIX = 'pending-task-';

const readGroupForm = (submittedForm: HTMLFormElement): GroupFormEntry => {
  const groupFormData = new FormData(submittedForm);
  return {
    taskGroupName: readFormText(groupFormData, 'groupName'),
    showRule: readFormRepeatRule(groupFormData, 'showRule'),
    windowStart: readFormText(groupFormData, 'windowStart'),
    windowEnd: readFormText(groupFormData, 'windowEnd'),
    uncheckRule: readFormRepeatRule(groupFormData, 'uncheckRule'),
    uncheckTime: readFormText(groupFormData, 'uncheckTime'),
  };
};

const importProblemOf = (fileName: string, importError: unknown): GroupImportReading | null =>
  importError instanceof ApiError && (importError.status === 422 || importError.status === 413)
    ? {
        kind: 'problem',
        problem: {
          fileName,
          message: importError.description,
          path: importError.errorPath ?? '',
        },
      }
    : null;

const checkImportCards = async (
  importReading: Extract<GroupImportReading, { kind: 'ready' }>,
): Promise<GroupImportReading> => {
  try {
    return { ...importReading, plainTasks: await previewGroupImport(importReading.importFile) };
  } catch (checkError) {
    const importProblem = importProblemOf(importReading.preview.fileName, checkError);
    if (importProblem !== null) return importProblem;
    reportAppError(checkError);
    return { ...importReading, plainTasks: [] };
  }
};

const countSiblings = (
  taskRecords: readonly TaskRecord[],
  parentTaskId: string | null,
  excludedTaskId: string,
) =>
  taskRecords.filter(
    (taskRecord) => taskRecord.parentId === parentTaskId && taskRecord.id !== excludedTaskId,
  ).length;

const pickStartingGroupId = (taskGroups: readonly TaskGroup[]) => {
  const findGroup = (taskGroupId: string | null) =>
    taskGroups.find((taskGroup) => taskGroup.id === taskGroupId);
  const addressedGroupId = new URLSearchParams(window.location.search).get(GROUP_QUERY_NAME);
  if (findGroup(addressedGroupId) !== undefined) return addressedGroupId;
  const lastTaskGroupId = localStorageTaskViewSource.findLastTaskGroupId();
  if (findGroup(lastTaskGroupId)?.hidden === false) return lastTaskGroupId;
  return firstDueGroupId(taskGroups);
};

const useTasksEvents = (states: ReturnType<typeof useTasksStates>) => {
  const { runningItems, handleReloadTracking } = useTracking();
  const hasRunningItems = runningItems !== null && runningItems.length > 0;
  const {
    taskGroups,
    selectedTaskGroupId,
    optimisticGroupTasks,
    actionsTargetGroupId,
    detailsTaskId,
    taskView,
    movingTaskId,
    moveDialogGroupId,
    moveDialogRecords,
    groupImportReading,
    setTaskGroups,
    setPageLoadError,
    setSelectedTaskGroupId,
    setOptimisticGroupTasks,
    setTaskView,
    setGroupLoadError,
    setIsGroupListCollapsed,
    setIsNotDueOpen,
    setActionsTargetGroupId,
    setRecentlyTickedIds,
    setDetailsTaskId,
    setDetailsError,
    setCollapsedTaskIds,
    setHighlightedTaskId,
    pendingTaskRename,
    setPendingTaskRename,
    setAddingSubtaskToId,
    setSubmittingDialogId,
    setActionsTargetTaskId,
    setMovingTaskId,
    setMoveDialogGroupId,
    setMoveDialogRecords,
    setMoveDialogTargets,
    setMoveTargetsLoadError,
    setGroupImportReading,
    setNow,
  } = states;
  const router = useRouter();
  const lastWriteIdRef = useRef(0);
  const lastTargetsLoadIdRef = useRef(0);
  const lastGroupLoadIdRef = useRef(0);
  const lastImportCheckIdRef = useRef(0);
  const openGroupIdRef = useRef<string | null>(null);
  const detailsTaskIdRef = useRef<string | null>(null);
  const runAfterPress = useAfterPress();
  const { rememberTicks, forgetTicks } = useRecentTicks(setRecentlyTickedIds);
  const { waitForUndo, sendPendingDeletes, dropPendingDeletes } = usePendingDeletes();

  useEffect(() => {
    detailsTaskIdRef.current = detailsTaskId;
  }, [detailsTaskId]);

  const refreshSidebarCounts = useCallback(
    (groupTasks: GroupTasks) =>
      setTaskGroups((currentTaskGroups) =>
        currentTaskGroups === null
          ? currentTaskGroups
          : currentTaskGroups.map((taskGroup) =>
              taskGroup.id === groupTasks.group.id
                ? {
                    ...taskGroup,
                    openTaskCount: groupTasks.openCount,
                    taskCount: groupTasks.tasks.length,
                  }
                : taskGroup,
            ),
      ),
    [setTaskGroups],
  );

  const startOpeningGroup = useCallback(
    (taskGroupId: string | null) => {
      sendPendingDeletes(false);
      lastGroupLoadIdRef.current += 1;
      openGroupIdRef.current = taskGroupId;
      setSelectedTaskGroupId(taskGroupId);
      setOptimisticGroupTasks(null);
      setGroupLoadError(null);
      setDetailsTaskId(null);
      setAddingSubtaskToId(null);
      setCollapsedTaskIds(new Set());
      if (taskGroupId !== null) localStorageTaskViewSource.saveLastTaskGroupId(taskGroupId);
      return lastGroupLoadIdRef.current;
    },
    [
      sendPendingDeletes,
      setAddingSubtaskToId,
      setCollapsedTaskIds,
      setDetailsTaskId,
      setGroupLoadError,
      setOptimisticGroupTasks,
      setSelectedTaskGroupId,
    ],
  );

  const openTaskGroup = useCallback(
    async (taskGroupId: string | null) => {
      const groupLoadId = startOpeningGroup(taskGroupId);
      if (taskGroupId === null) return null;
      try {
        const loadedGroupTasks = await findGroupTasks(taskGroupId);
        if (groupLoadId !== lastGroupLoadIdRef.current) return null;
        setOptimisticGroupTasks(startOptimisticGroupTasks(loadedGroupTasks));
        refreshSidebarCounts(loadedGroupTasks);
        return loadedGroupTasks;
      } catch (loadError) {
        const groupError = toAppError(loadError);
        if (groupLoadId === lastGroupLoadIdRef.current) setGroupLoadError(groupError);
        return null;
      }
    },
    [refreshSidebarCounts, setGroupLoadError, setOptimisticGroupTasks, startOpeningGroup],
  );

  const showGroupInAddress = useCallback(
    (taskGroupId: string | null) =>
      router.replace(
        taskGroupId === null ? TASKS_PATH : `${TASKS_PATH}?${GROUP_QUERY_NAME}=${taskGroupId}`,
        { scroll: false },
      ),
    [router],
  );

  const goToTaskGroup = useCallback(
    async (taskGroupId: string | null) => {
      showGroupInAddress(taskGroupId);
      await openTaskGroup(taskGroupId);
    },
    [openTaskGroup, showGroupInAddress],
  );

  const handleLoadPage = useCallback(async () => {
    setPageLoadError(null);
    setNow(new Date());
    const rememberedTaskView = localStorageTaskViewSource.findTaskView();
    setTaskView(rememberedTaskView);
    setIsGroupListCollapsed(localStorageTaskViewSource.findIsGroupListCollapsed());
    setIsNotDueOpen(localStorageTaskViewSource.findIsNotDueOpen());
    const addressedTaskId = new URLSearchParams(window.location.search).get(TASK_QUERY_NAME);
    try {
      const loadedTaskGroups = await findTaskGroups();
      setTaskGroups(loadedTaskGroups);
      const startingGroupId = pickStartingGroupId(loadedTaskGroups);
      const loadedGroupTasks = await openTaskGroup(startingGroupId);
      if (addressedTaskId === null) return;
      showGroupInAddress(startingGroupId);
      const addressedTask = loadedGroupTasks?.tasks.find(
        (taskRecord) => taskRecord.id === addressedTaskId,
      );
      if (addressedTask === undefined) {
        if (loadedGroupTasks !== null) reportMissingItem('task');
        return;
      }
      if (addressedTask.isDone && rememberedTaskView === 'open') setTaskView('all');
      setHighlightedTaskId(addressedTask.id);
    } catch (pageError) {
      if (!(pageError instanceof AppError)) throw pageError;
      setPageLoadError(pageError);
    }
  }, [
    openTaskGroup,
    setHighlightedTaskId,
    setIsGroupListCollapsed,
    setIsNotDueOpen,
    setNow,
    setPageLoadError,
    setTaskGroups,
    setTaskView,
    showGroupInAddress,
  ]);

  const handleClearTaskHighlight = useCallback(
    () => setHighlightedTaskId(null),
    [setHighlightedTaskId],
  );

  const handleSelectTaskGroup = useCallback(
    (taskGroupId: string) => {
      if (taskGroupId === selectedTaskGroupId) return;
      void goToTaskGroup(taskGroupId);
    },
    [goToTaskGroup, selectedTaskGroupId],
  );

  const handleRetryGroup = useCallback(
    () => void openTaskGroup(selectedTaskGroupId),
    [openTaskGroup, selectedTaskGroupId],
  );

  const handleOpenGroup = useCallback(
    (taskGroupId: string | null) => void goToTaskGroup(taskGroupId),
    [goToTaskGroup],
  );
  const { handleHideGroup, handleShowGroup } = useGroupVisibility({
    taskGroups,
    selectedTaskGroupId,
    setTaskGroups,
    onOpenGroup: handleOpenGroup,
  });

  const handleSetGroupListCollapsed = useCallback(
    (isCollapsed: boolean) => {
      setIsGroupListCollapsed(isCollapsed);
      localStorageTaskViewSource.saveIsGroupListCollapsed(isCollapsed);
    },
    [setIsGroupListCollapsed],
  );

  const handleSetNotDueOpen = useCallback(
    (isOpen: boolean) => {
      setIsNotDueOpen(isOpen);
      localStorageTaskViewSource.saveIsNotDueOpen(isOpen);
    },
    [setIsNotDueOpen],
  );

  const applyAffectedGroups = useCallback(
    (affectedGroups: readonly AffectedGroup[]) =>
      setTaskGroups((currentTaskGroups) =>
        currentTaskGroups === null
          ? currentTaskGroups
          : currentTaskGroups.map((taskGroup) => {
              const affectedGroup = affectedGroups.find(
                (candidateGroup) => candidateGroup.id === taskGroup.id,
              );
              return affectedGroup === undefined
                ? taskGroup
                : {
                    ...taskGroup,
                    openTaskCount: affectedGroup.openTaskCount,
                    taskCount: affectedGroup.taskCount,
                  };
            }),
      ),
    [setTaskGroups],
  );

  const runTaskWrite = useCallback(
    async (
      localChange: LocalTaskChange,
      sendWrite: () => Promise<GroupTasks>,
      onFail: (writeError: unknown) => void = reportAppError,
    ) => {
      lastWriteIdRef.current += 1;
      const writeId = lastWriteIdRef.current;
      setOptimisticGroupTasks((currentState) =>
        currentState === null ? currentState : startWrite(currentState, writeId, localChange),
      );
      try {
        const answeredGroupTasks = await sendWrite();
        announceBoardChanged();
        refreshSidebarCounts(answeredGroupTasks);
        if (openGroupIdRef.current !== answeredGroupTasks.group.id) return;
        lastGroupLoadIdRef.current += 1;
        setGroupLoadError(null);
        setOptimisticGroupTasks((currentState) =>
          currentState === null
            ? startOptimisticGroupTasks(answeredGroupTasks)
            : confirmWrite(currentState, writeId, answeredGroupTasks),
        );
      } catch (writeError) {
        setOptimisticGroupTasks((currentState) =>
          currentState === null ? currentState : failWrite(currentState, writeId),
        );
        onFail(writeError);
      }
    },
    [refreshSidebarCounts, setGroupLoadError, setOptimisticGroupTasks],
  );

  const handleAddTask = useCallback(
    (enteredName: string, parentTaskId: string | null) => {
      if (selectedTaskGroupId === null || enteredName.trim() === '') return false;
      setAddingSubtaskToId(null);
      if (parentTaskId !== null) {
        setCollapsedTaskIds(
          (currentIds) => new Set([...currentIds].filter((taskId) => taskId !== parentTaskId)),
        );
      }
      void runTaskWrite(
        {
          kind: 'add',
          taskRecord: {
            id: `${PENDING_TASK_ID_PREFIX}${lastWriteIdRef.current + 1}`,
            parentId: parentTaskId,
            position: 0,
            name: enteredName.trim(),
            isDone: false,
            estimateMinutes: null,
            card: null,
            trackedEventCount: 0,
            priority: 'normal',
            due: null,
            planBetween: null,
          },
        },
        () => addTask({ taskGroupId: selectedTaskGroupId, taskName: enteredName, parentTaskId }),
      );
      return true;
    },
    [runTaskWrite, selectedTaskGroupId, setAddingSubtaskToId, setCollapsedTaskIds],
  );

  const shownTaskRecords = useMemo(
    () => (optimisticGroupTasks === null ? [] : visibleGroupTasks(optimisticGroupTasks).tasks),
    [optimisticGroupTasks],
  );

  const saveTaskChanges = useCallback(
    (taskId: string, taskChanges: TaskFieldChanges, renameEvents?: boolean) => {
      setDetailsError(null);
      void runTaskWrite(
        { kind: 'update', taskId, taskChanges },
        () => updateTask({ taskId, taskChanges, renameEvents }),
        (saveError) => {
          if (detailsTaskIdRef.current === taskId) setDetailsError(toAppError(saveError));
          else reportAppError(saveError);
        },
      );
    },
    [runTaskWrite, setDetailsError],
  );

  const handleSaveTaskName = useCallback(
    (taskId: string, enteredName: string, isTaskRunning: boolean) => {
      const nextName = enteredName.trim();
      const editedRecord = shownTaskRecords.find((taskRecord) => taskRecord.id === taskId);
      if (editedRecord === undefined || nextName === '' || nextName === editedRecord.name) return;
      const eventCount = trackedEventCountOf(editedRecord.trackedEventCount, isTaskRunning);
      if (eventCount === 0) {
        saveTaskChanges(taskId, { name: nextName }, false);
        return;
      }
      setPendingTaskRename({
        taskId,
        renameRequest: { eventCount, previousName: editedRecord.name, nextName },
      });
      runAfterPress(() => showPopover(RENAME_TASK_EVENTS_DIALOG_ID));
    },
    [runAfterPress, saveTaskChanges, setPendingTaskRename, shownTaskRecords],
  );

  const handleAnswerTaskRename = useCallback(
    (renameAnswer: RenameEventsAnswer) => {
      setPendingTaskRename(null);
      if (pendingTaskRename === null || renameAnswer === 'cancel') return;
      saveTaskChanges(
        pendingTaskRename.taskId,
        { name: pendingTaskRename.renameRequest.nextName },
        renameAnswer === 'rename-all',
      );
    },
    [pendingTaskRename, saveTaskChanges, setPendingTaskRename],
  );

  const handleSaveTaskEstimate = useCallback(
    (taskId: string, estimateText: string) => {
      try {
        const estimateMinutes = readEstimateMinutes(estimateText);
        const editedRecord = shownTaskRecords.find((taskRecord) => taskRecord.id === taskId);
        if (editedRecord === undefined || editedRecord.estimateMinutes === estimateMinutes) return;
        saveTaskChanges(taskId, { estimateMinutes });
      } catch (estimateError) {
        setDetailsError(toAppError(estimateError));
      }
    },
    [saveTaskChanges, setDetailsError, shownTaskRecords],
  );

  const handleSaveTaskPlanning = useCallback(
    (taskId: string, planningChanges: Partial<TaskPlanning>) =>
      saveTaskChanges(taskId, planningChanges),
    [saveTaskChanges],
  );

  const handleSavePlanBetween = useCallback(
    (taskId: string, windowStart: string, windowEnd: string) => {
      try {
        saveTaskChanges(taskId, { planBetween: readPlanBetween(windowStart, windowEnd) });
      } catch (windowError) {
        setDetailsError(toAppError(windowError));
      }
    },
    [saveTaskChanges, setDetailsError],
  );

  const handleOpenTaskDetails = useCallback(
    (taskId: string) => {
      if (taskId.startsWith(PENDING_TASK_ID_PREFIX)) return;
      hidePopover(TASK_ACTIONS_MENU_ID);
      setDetailsError(null);
      setDetailsTaskId(taskId);
    },
    [setDetailsError, setDetailsTaskId],
  );

  const handleCloseTaskDetails = useCallback(() => {
    setDetailsError(null);
    setDetailsTaskId(null);
  }, [setDetailsError, setDetailsTaskId]);

  const handleToggleTaskDone = useCallback(
    (taskId: string, isDone: boolean) => {
      if (taskId.startsWith(PENDING_TASK_ID_PREFIX)) return;
      const subtreeIds = collectSubtreeIds(shownTaskRecords, taskId);
      if (isDone && taskView === 'open') {
        rememberTicks(
          shownTaskRecords
            .filter((taskRecord) => subtreeIds.has(taskRecord.id) && !taskRecord.isDone)
            .map((taskRecord) => taskRecord.id),
        );
      }
      if (!isDone) forgetTicks([taskId]);
      void runTaskWrite({ kind: isDone ? 'complete' : 'reopen', taskId }, async () => {
        const answeredGroupTasks = await setTaskDone({ taskId, isDone });
        if (isDone && hasRunningItems) handleReloadTracking();
        return answeredGroupTasks;
      });
    },
    [
      forgetTicks,
      handleReloadTracking,
      hasRunningItems,
      rememberTicks,
      runTaskWrite,
      shownTaskRecords,
      taskView,
    ],
  );

  const handleDeleteTask = useCallback(
    (taskId: string) => {
      hidePopover(TASK_ACTIONS_MENU_ID);
      const deletedRecord = shownTaskRecords.find((taskRecord) => taskRecord.id === taskId);
      if (deletedRecord === undefined || taskId.startsWith(PENDING_TASK_ID_PREFIX)) return;
      handleCloseTaskDetails();
      const subtaskCount = collectSubtreeIds(shownTaskRecords, taskId).size - 1;
      void runTaskWrite(
        { kind: 'delete', taskId },
        async () => {
          const outlivesPage = await waitForUndo(
            taskId,
            deletedRecord.name,
            subtaskCount,
            deletedRecord.card !== null,
          );
          return deleteTask({ taskId, outlivesPage });
        },
        (deleteError) => {
          if (!(deleteError instanceof DeleteUndone)) reportAppError(deleteError);
        },
      );
    },
    [handleCloseTaskDetails, runTaskWrite, shownTaskRecords, waitForUndo],
  );

  const handleToggleTaskExpanded = useCallback(
    (taskId: string) =>
      setCollapsedTaskIds((currentIds) => {
        const nextIds = new Set(currentIds);
        if (nextIds.has(taskId)) nextIds.delete(taskId);
        else nextIds.add(taskId);
        return nextIds;
      }),
    [setCollapsedTaskIds],
  );

  const handleChooseTaskView = useCallback(
    (chosenTaskView: TaskView) => {
      setTaskView(chosenTaskView);
      localStorageTaskViewSource.saveTaskView(chosenTaskView);
    },
    [setTaskView],
  );

  const handleStartAddingSubtask = useCallback(
    (taskId: string) => {
      setDetailsTaskId(null);
      setAddingSubtaskToId(taskId);
      setCollapsedTaskIds(
        (currentIds) => new Set([...currentIds].filter((collapsedId) => collapsedId !== taskId)),
      );
    },
    [setAddingSubtaskToId, setCollapsedTaskIds, setDetailsTaskId],
  );

  const handleCancelTaskEditor = useCallback(
    () => setAddingSubtaskToId(null),
    [setAddingSubtaskToId],
  );

  const handleOpenGroupActions = useCallback(
    (taskGroupId: string) => setActionsTargetGroupId(taskGroupId),
    [setActionsTargetGroupId],
  );

  const submitGroupDialog = useCallback(
    async (dialogId: string, saveGroup: () => Promise<void>) => {
      setSubmittingDialogId(dialogId);
      try {
        await saveGroup();
        hidePopover(dialogId);
      } catch (groupError) {
        reportAppError(groupError);
      } finally {
        setSubmittingDialogId(null);
      }
    },
    [setSubmittingDialogId],
  );

  const handleSubmitNewGroup = useCallback(
    async (submitEvent: FormEvent<HTMLFormElement>) => {
      submitEvent.preventDefault();
      const newGroupForm = submitEvent.currentTarget;
      await submitGroupDialog(NEW_GROUP_DIALOG_ID, async () => {
        const createdTaskGroup = await createTaskGroup(readGroupForm(newGroupForm));
        setTaskGroups((currentTaskGroups) => [createdTaskGroup, ...(currentTaskGroups ?? [])]);
        newGroupForm.reset();
        await goToTaskGroup(createdTaskGroup.id);
      });
    },
    [goToTaskGroup, setTaskGroups, submitGroupDialog],
  );

  const handleSubmitGroupSettings = useCallback(
    async (submitEvent: FormEvent<HTMLFormElement>) => {
      submitEvent.preventDefault();
      if (actionsTargetGroupId === null) return;
      const settingsForm = submitEvent.currentTarget;
      await submitGroupDialog(GROUP_SETTINGS_DIALOG_ID, async () => {
        const updatedTaskGroup = await updateTaskGroup({
          taskGroupId: actionsTargetGroupId,
          ...readGroupForm(settingsForm),
        });
        setTaskGroups((currentTaskGroups) =>
          (currentTaskGroups ?? []).map((taskGroup) =>
            taskGroup.id === updatedTaskGroup.id ? updatedTaskGroup : taskGroup,
          ),
        );
        setOptimisticGroupTasks((currentState) =>
          currentState === null || currentState.confirmedGroupTasks.group.id !== updatedTaskGroup.id
            ? currentState
            : {
                ...currentState,
                confirmedGroupTasks: {
                  ...currentState.confirmedGroupTasks,
                  group: {
                    id: updatedTaskGroup.id,
                    name: updatedTaskGroup.name,
                  },
                },
              },
        );
      });
    },
    [actionsTargetGroupId, setOptimisticGroupTasks, setTaskGroups, submitGroupDialog],
  );

  const handleConfirmDeleteGroup = useCallback(async () => {
    if (actionsTargetGroupId === null) return;
    await submitGroupDialog(DELETE_GROUP_DIALOG_ID, async () => {
      await deleteTaskGroup(actionsTargetGroupId);
      hidePopover(GROUP_SETTINGS_DIALOG_ID);
      const remainingTaskGroups = (taskGroups ?? []).filter(
        (taskGroup) => taskGroup.id !== actionsTargetGroupId,
      );
      setTaskGroups(remainingTaskGroups);
      if (actionsTargetGroupId !== openGroupIdRef.current) return;
      dropPendingDeletes();
      await goToTaskGroup(firstDueGroupId(remainingTaskGroups));
    });
  }, [
    actionsTargetGroupId,
    dropPendingDeletes,
    goToTaskGroup,
    setTaskGroups,
    submitGroupDialog,
    taskGroups,
  ]);

  const sendMove = useCallback(
    (taskId: string, targetGroupId: string, parentTaskId: string | null, position: number) => {
      if (selectedTaskGroupId === null) return;
      const localChange: LocalTaskChange =
        targetGroupId === selectedTaskGroupId
          ? { kind: 'move', taskId, parentId: parentTaskId, position }
          : { kind: 'leave', taskId };
      void runTaskWrite(localChange, async () => {
        const movedGroupTasks: MovedGroupTasks = await moveTask({
          taskId,
          moveTarget: { groupId: targetGroupId, parentId: parentTaskId, position },
        });
        applyAffectedGroups(movedGroupTasks.affectedGroups);
        return movedGroupTasks;
      });
    },
    [applyAffectedGroups, runTaskWrite, selectedTaskGroupId],
  );

  const handleOpenTaskActions = useCallback(
    (taskId: string) => setActionsTargetTaskId(taskId),
    [setActionsTargetTaskId],
  );

  const handleMoveTaskBy = useCallback(
    (taskId: string, positionStep: number) => {
      hidePopover(TASK_ACTIONS_MENU_ID);
      const movingRecord = shownTaskRecords.find((taskRecord) => taskRecord.id === taskId);
      if (movingRecord === undefined || selectedTaskGroupId === null) return;
      const targetPosition = movingRecord.position + positionStep;
      const lastPosition = countSiblings(shownTaskRecords, movingRecord.parentId, taskId);
      if (targetPosition < 0 || targetPosition > lastPosition) return;
      sendMove(taskId, selectedTaskGroupId, movingRecord.parentId, targetPosition);
    },
    [selectedTaskGroupId, sendMove, shownTaskRecords],
  );

  const handleDropTask = useCallback(
    (
      draggedTaskId: string,
      targetTaskId: string,
      placement: DropPlacement,
      isTargetExpanded: boolean,
    ) => {
      const taskDrop = placeOfDrop({
        taskRecords: shownTaskRecords,
        draggedTaskId,
        targetTaskId,
        placement,
        isTargetExpanded,
      });
      if (taskDrop === null || selectedTaskGroupId === null) return;
      sendMove(draggedTaskId, selectedTaskGroupId, taskDrop.parentId, taskDrop.position);
    },
    [selectedTaskGroupId, sendMove, shownTaskRecords],
  );

  const handleOpenMoveDialog = useCallback(
    (taskId: string) => {
      hidePopover(TASK_ACTIONS_MENU_ID);
      lastTargetsLoadIdRef.current += 1;
      setMoveTargetsLoadError(null);
      setMovingTaskId(taskId);
      setMoveDialogGroupId(selectedTaskGroupId);
      setMoveDialogRecords(shownTaskRecords);
      setMoveDialogTargets(buildMoveTargets(shownTaskRecords, taskId));
      showPopover(MOVE_TASK_DIALOG_ID);
    },
    [
      selectedTaskGroupId,
      setMoveDialogGroupId,
      setMoveDialogRecords,
      setMoveDialogTargets,
      setMoveTargetsLoadError,
      setMovingTaskId,
      shownTaskRecords,
    ],
  );

  const handleChooseMoveGroup = useCallback(
    async (chosenTaskGroupId: string) => {
      lastTargetsLoadIdRef.current += 1;
      const targetsLoadId = lastTargetsLoadIdRef.current;
      setMoveTargetsLoadError(null);
      setMoveDialogGroupId(chosenTaskGroupId);
      if (chosenTaskGroupId === selectedTaskGroupId) {
        setMoveDialogRecords(shownTaskRecords);
        setMoveDialogTargets(buildMoveTargets(shownTaskRecords, movingTaskId));
        return;
      }
      setMoveDialogRecords(null);
      setMoveDialogTargets(null);
      try {
        const chosenGroupTasks = await findGroupTasks(chosenTaskGroupId);
        if (targetsLoadId !== lastTargetsLoadIdRef.current) return;
        setMoveDialogRecords(chosenGroupTasks.tasks);
        setMoveDialogTargets(buildMoveTargets(chosenGroupTasks.tasks, null));
      } catch (loadError) {
        const targetsError = toAppError(loadError);
        if (targetsLoadId === lastTargetsLoadIdRef.current) setMoveTargetsLoadError(targetsError);
      }
    },
    [
      movingTaskId,
      selectedTaskGroupId,
      setMoveDialogGroupId,
      setMoveDialogRecords,
      setMoveDialogTargets,
      setMoveTargetsLoadError,
      shownTaskRecords,
    ],
  );

  const handleSubmitMove = useCallback(
    (submitEvent: FormEvent<HTMLFormElement>) => {
      submitEvent.preventDefault();
      if (movingTaskId === null || moveDialogGroupId === null || moveDialogRecords === null) {
        return;
      }
      const chosenParentId = readFormText(new FormData(submitEvent.currentTarget), 'move-parent');
      const parentTaskId = chosenParentId === '' ? null : chosenParentId;
      hidePopover(MOVE_TASK_DIALOG_ID);
      sendMove(
        movingTaskId,
        moveDialogGroupId,
        parentTaskId,
        countSiblings(moveDialogRecords, parentTaskId, movingTaskId),
      );
      setMovingTaskId(null);
    },
    [moveDialogGroupId, moveDialogRecords, movingTaskId, sendMove, setMovingTaskId],
  );

  const handleChooseImportFile = useCallback(
    async (chosenFile: File | null) => {
      if (chosenFile === null) return;
      lastImportCheckIdRef.current += 1;
      const importCheckId = lastImportCheckIdRef.current;
      if (chosenFile.size > MAX_IMPORT_FILE_BYTES) {
        setGroupImportReading({
          kind: 'problem',
          problem: {
            fileName: chosenFile.name,
            message: 'The file is larger than 1 MB.',
            path: '',
          },
        });
        return;
      }
      const importReading = readGroupImport(chosenFile.name, await chosenFile.text());
      if (importCheckId !== lastImportCheckIdRef.current) return;
      setGroupImportReading(importReading);
      if (importReading.kind !== 'ready' || importReading.plainTasks !== null) return;
      const checkedReading = await checkImportCards(importReading);
      if (importCheckId === lastImportCheckIdRef.current) setGroupImportReading(checkedReading);
    },
    [setGroupImportReading],
  );

  const handleSubmitImport = useCallback(
    async (submitEvent: FormEvent<HTMLFormElement>) => {
      submitEvent.preventDefault();
      if (groupImportReading?.kind !== 'ready') return;
      const importedFileName = groupImportReading.preview.fileName;
      setSubmittingDialogId(IMPORT_GROUP_DIALOG_ID);
      try {
        const importedGroupTasks = await importGroup(groupImportReading.importFile);
        const importedTaskGroup: TaskGroup = {
          ...importedGroupTasks.group,
          hidden: false,
          shows: null,
          unchecks: null,
          card: null,
          timetable: ALWAYS_DUE_TIMETABLE,
          openTaskCount: importedGroupTasks.openCount,
          taskCount: importedGroupTasks.tasks.length,
        };
        setTaskGroups((currentTaskGroups) => [importedTaskGroup, ...(currentTaskGroups ?? [])]);
        showGroupInAddress(importedTaskGroup.id);
        startOpeningGroup(importedTaskGroup.id);
        setOptimisticGroupTasks(startOptimisticGroupTasks(importedGroupTasks));
        setGroupImportReading(null);
        hidePopover(IMPORT_GROUP_DIALOG_ID);
      } catch (importError) {
        const importProblem = importProblemOf(importedFileName, importError);
        if (importProblem === null) reportAppError(importError);
        else setGroupImportReading(importProblem);
      } finally {
        setSubmittingDialogId(null);
      }
    },
    [
      groupImportReading,
      setGroupImportReading,
      setOptimisticGroupTasks,
      setSubmittingDialogId,
      setTaskGroups,
      showGroupInAddress,
      startOpeningGroup,
    ],
  );

  const handleApplyFinishedGroupTasks = useCallback(
    (finishedGroupTasks: GroupTasks) => {
      refreshSidebarCounts(finishedGroupTasks);
      setOptimisticGroupTasks((currentState) =>
        currentState === null ||
        currentState.confirmedGroupTasks.group.id !== finishedGroupTasks.group.id
          ? currentState
          : { ...currentState, confirmedGroupTasks: finishedGroupTasks },
      );
    },
    [refreshSidebarCounts, setOptimisticGroupTasks],
  );

  const handleRefreshTimetables = useCallback(async () => {
    setNow(new Date());
    try {
      const [refreshedTaskGroups, refreshedGroupTasks] = await Promise.all([
        findTaskGroups(),
        selectedTaskGroupId === null ? null : findGroupTasks(selectedTaskGroupId),
      ]);
      setTaskGroups(refreshedTaskGroups);
      if (refreshedGroupTasks !== null) handleApplyFinishedGroupTasks(refreshedGroupTasks);
    } catch (refreshError) {
      reportAppError(refreshError);
    }
  }, [handleApplyFinishedGroupTasks, selectedTaskGroupId, setNow, setTaskGroups]);

  const handleItemPlaced = useCallback(() => {
    announceBoardChanged();
    void handleRefreshTimetables();
  }, [handleRefreshTimetables]);

  const handleTakeOffBoard = useCallback(
    async (cardId: string) => {
      try {
        await takeCardOffBoard(cardId);
        handleItemPlaced();
      } catch (takeOffError) {
        reportAppError(takeOffError);
      }
    },
    [handleItemPlaced],
  );

  return {
    handleItemPlaced,
    handleTakeOffBoard,
    handleRetryGroup,
    handleHideGroup,
    handleShowGroup,
    handleSetGroupListCollapsed,
    handleSetNotDueOpen,
    handleOpenGroupActions,
    handleOpenTaskDetails,
    handleCloseTaskDetails,
    handleSaveTaskName,
    handleSaveTaskEstimate,
    handleSaveTaskPlanning,
    handleSavePlanBetween,
    handleDeleteTask,
    handleClearTaskHighlight,
    handleRefreshTimetables,
    handleApplyFinishedGroupTasks,
    handleOpenTaskActions,
    handleMoveTaskBy,
    handleDropTask,
    handleOpenMoveDialog,
    handleChooseMoveGroup,
    handleSubmitMove,
    handleChooseImportFile,
    handleSubmitImport,
    handleLoadPage,
    handleSelectTaskGroup,
    handleAddTask,
    handleAnswerTaskRename,
    handleToggleTaskDone,
    handleToggleTaskExpanded,
    handleChooseTaskView,
    handleStartAddingSubtask,
    handleCancelTaskEditor,
    handleSubmitNewGroup,
    handleSubmitGroupSettings,
    handleConfirmDeleteGroup,
  };
};

export default useTasksEvents;
