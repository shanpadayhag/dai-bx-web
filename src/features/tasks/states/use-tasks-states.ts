import { useState } from 'react';
import type AppError from '@/core/app-error';
import type { TaskView } from '@/features/tasks/data_sources/local_storage/task-view-source';
import type { GroupImportReading } from '@/features/tasks/entities/group-import-preview';
import type MoveTarget from '@/features/tasks/entities/move-target';
import type { OptimisticGroupTasks } from '@/features/tasks/entities/optimistic-group-tasks';
import type TaskRecord from '@/features/tasks/entities/task-record';
import type TaskGroup from '@/features/tasks/entities/task-group';
import type PendingTaskRename from '@/features/tasks/entities/pending-task-rename';

const useTasksStates = () => {
  const [taskGroups, setTaskGroups] = useState<readonly TaskGroup[] | null>(null);
  const [pageLoadError, setPageLoadError] = useState<AppError | null>(null);
  const [selectedTaskGroupId, setSelectedTaskGroupId] = useState<string | null>(null);
  const [optimisticGroupTasks, setOptimisticGroupTasks] = useState<OptimisticGroupTasks | null>(
    null,
  );
  const [taskView, setTaskView] = useState<TaskView>('all');
  const [groupLoadError, setGroupLoadError] = useState<AppError | null>(null);
  const [isGroupListCollapsed, setIsGroupListCollapsed] = useState(false);
  const [isNotDueOpen, setIsNotDueOpen] = useState(false);
  const [actionsTargetGroupId, setActionsTargetGroupId] = useState<string | null>(null);
  const [recentlyTickedIds, setRecentlyTickedIds] = useState<ReadonlySet<string>>(new Set());
  const [collapsedTaskIds, setCollapsedTaskIds] = useState<ReadonlySet<string>>(new Set());
  const [highlightedTaskId, setHighlightedTaskId] = useState<string | null>(null);
  const [detailsTaskId, setDetailsTaskId] = useState<string | null>(null);
  const [detailsError, setDetailsError] = useState<AppError | null>(null);
  const [pendingTaskRename, setPendingTaskRename] = useState<PendingTaskRename | null>(null);
  const [addingSubtaskToId, setAddingSubtaskToId] = useState<string | null>(null);
  const [submittingDialogId, setSubmittingDialogId] = useState<string | null>(null);
  const [actionsTargetTaskId, setActionsTargetTaskId] = useState<string | null>(null);
  const [movingTaskId, setMovingTaskId] = useState<string | null>(null);
  const [moveDialogGroupId, setMoveDialogGroupId] = useState<string | null>(null);
  const [moveDialogRecords, setMoveDialogRecords] = useState<readonly TaskRecord[] | null>(null);
  const [moveDialogTargets, setMoveDialogTargets] = useState<readonly MoveTarget[] | null>(null);
  const [moveTargetsLoadError, setMoveTargetsLoadError] = useState<AppError | null>(null);
  const [groupImportReading, setGroupImportReading] = useState<GroupImportReading | null>(null);
  const [now, setNow] = useState(() => new Date());

  return {
    now,
    setNow,
    taskGroups,
    setTaskGroups,
    pageLoadError,
    setPageLoadError,
    selectedTaskGroupId,
    setSelectedTaskGroupId,
    optimisticGroupTasks,
    setOptimisticGroupTasks,
    taskView,
    setTaskView,
    groupLoadError,
    setGroupLoadError,
    isGroupListCollapsed,
    setIsGroupListCollapsed,
    isNotDueOpen,
    setIsNotDueOpen,
    actionsTargetGroupId,
    setActionsTargetGroupId,
    recentlyTickedIds,
    setRecentlyTickedIds,
    detailsTaskId,
    setDetailsTaskId,
    detailsError,
    setDetailsError,
    collapsedTaskIds,
    setCollapsedTaskIds,
    highlightedTaskId,
    setHighlightedTaskId,
    pendingTaskRename,
    setPendingTaskRename,
    addingSubtaskToId,
    setAddingSubtaskToId,
    submittingDialogId,
    setSubmittingDialogId,
    actionsTargetTaskId,
    setActionsTargetTaskId,
    movingTaskId,
    setMovingTaskId,
    moveDialogGroupId,
    setMoveDialogGroupId,
    moveDialogRecords,
    setMoveDialogRecords,
    moveDialogTargets,
    setMoveDialogTargets,
    moveTargetsLoadError,
    setMoveTargetsLoadError,
    groupImportReading,
    setGroupImportReading,
  };
};

export default useTasksStates;
