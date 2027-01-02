'use client';

import { CalendarClock, WifiOff, RotateCw } from 'lucide-react';
import { useEffect, useMemo } from 'react';
import Button from '@/core/components/atoms/button';
import EmptyState from '@/core/components/molecules/empty-state';
import LoadFailed from '@/core/components/molecules/load-failed';
import LoadingStatus from '@/core/components/molecules/loading-status';
import PageHeader from '@/core/components/molecules/page-header';
import RenameEventsDialog from '@/core/components/organisms/rename-events-dialog';
import JUMP_HIGHLIGHT_MILLIS from '@/core/jump-highlight';
import hidePopover, { showPopover } from '@/core/popover';
import useTasksChanged from '@/core/tasks-changed';
import useMediaQuery, { COMPUTER_WIDTH_QUERY } from '@/core/use-media-query';
import { partsInZone, wallClockInZone } from '@/core/zoned-time';
import PutOnBoardDialog from '@/features/items/components/put-on-board-dialog';
import TakeOffBoardDialog from '@/features/items/components/take-off-board-dialog';
import TaskItemPanel from '@/features/items/components/task-item-panel';
import usePutOnBoard from '@/features/items/events/use-put-on-board';
import useTakeOffBoard from '@/features/items/events/use-take-off-board';
import AllDoneState from '@/features/tasks/components/all-done-state';
import DeleteGroupDialog from '@/features/tasks/components/delete-group-dialog';
import EmptyGroupState from '@/features/tasks/components/empty-group-state';
import GroupActionsMenu from '@/features/tasks/components/group-actions-menu';
import GroupFormDialog from '@/features/tasks/components/group-form-dialog';
import ImportGroupDialog from '@/features/tasks/components/import-group-dialog';
import MoveTaskDialog from '@/features/tasks/components/move-task-dialog';
import NewTaskField from '@/features/tasks/components/new-task-field';
import NoGroupsState from '@/features/tasks/components/no-groups-state';
import TaskActionsMenu from '@/features/tasks/components/task-actions-menu';
import TaskGroupList from '@/features/tasks/components/task-group-list';
import TaskGroupSwitcher from '@/features/tasks/components/task-group-switcher';
import { taskRowId } from '@/features/tasks/components/task-row';
import { TaskRowsSkeleton } from '@/features/tasks/components/task-row-skeleton';
import TaskTree from '@/features/tasks/components/task-tree';
import TasksHeader from '@/features/tasks/components/tasks-header';
import TasksPageSkeleton, {
  TASKS_CARD_CLASS_NAME,
  TASKS_COLUMN_CLASS_NAME,
  tasksPageClassName,
} from '@/features/tasks/components/tasks-page-skeleton';
import { describeGroupAvailability } from '@/features/tasks/entities/group-schedule';
import { openTaskRecords } from '@/features/tasks/entities/open-task-records';
import { visibleGroupTasks } from '@/features/tasks/entities/optimistic-group-tasks';
import { collectSubtreeIds } from '@/features/tasks/entities/task-record-changes';
import { buildTaskTree } from '@/features/tasks/entities/task-tree';
import useTasksEvents, {
  DELETE_GROUP_DIALOG_ID,
  GROUP_ACTIONS_MENU_ID,
  GROUP_SETTINGS_DIALOG_ID,
  IMPORT_GROUP_DIALOG_ID,
  MOVE_TASK_DIALOG_ID,
  NEW_GROUP_DIALOG_ID,
  RENAME_TASK_EVENTS_DIALOG_ID,
  TASK_ACTIONS_MENU_ID,
} from '@/features/tasks/events/use-tasks-events';
import useTimetableRefresh from '@/features/tasks/events/use-timetable-refresh';
import useTasksStates from '@/features/tasks/states/use-tasks-states';
import { RUNNING_LIST_ID } from '@/features/tracking/events/use-tracking-events';
import { useTracking } from '@/features/tracking/states/tracking-context';

const TasksPage = () => {
  const states = useTasksStates();
  const events = useTasksEvents(states);
  const { handleLoadPage, handleClearTaskHighlight } = events;
  const { highlightedTaskId } = states;

  const { runningSourceIds, lastFinishedItem, handleStartTask, calendarTimeZone } = useTracking();
  const isComputer = useMediaQuery(COMPUTER_WIDTH_QUERY);
  const { now } = states;
  const todayDate = partsInZone(now, calendarTimeZone).calendarDate;
  const { handleApplyFinishedGroupTasks, handleRefreshTimetables } = events;

  const putOnBoard = usePutOnBoard(events.handleItemPlaced);
  const takeOffBoard = useTakeOffBoard((cardId) => void events.handleTakeOffBoard(cardId));

  useTimetableRefresh(states.taskGroups, now, handleRefreshTimetables);
  useTasksChanged(handleRefreshTimetables);

  useEffect(() => {
    void handleLoadPage();
  }, [handleLoadPage]);

  useEffect(() => {
    if (highlightedTaskId === null) return;
    document.getElementById(taskRowId(highlightedTaskId))?.scrollIntoView?.({ block: 'center' });
    const highlightTimer = window.setTimeout(handleClearTaskHighlight, JUMP_HIGHLIGHT_MILLIS);
    return () => window.clearTimeout(highlightTimer);
  }, [handleClearTaskHighlight, highlightedTaskId]);

  useEffect(() => {
    if (lastFinishedItem?.groupTasks !== undefined) {
      handleApplyFinishedGroupTasks(lastFinishedItem.groupTasks);
    }
  }, [handleApplyFinishedGroupTasks, lastFinishedItem]);

  const shownGroupTasks = useMemo(
    () =>
      states.optimisticGroupTasks === null ? null : visibleGroupTasks(states.optimisticGroupTasks),
    [states.optimisticGroupTasks],
  );
  const taskTree = useMemo(() => {
    if (shownGroupTasks === null) return [];
    const shownRecords =
      states.taskView === 'open'
        ? openTaskRecords(shownGroupTasks.tasks, states.recentlyTickedIds)
        : shownGroupTasks.tasks;
    return buildTaskTree(shownRecords, states.collapsedTaskIds, runningSourceIds);
  }, [
    runningSourceIds,
    shownGroupTasks,
    states.collapsedTaskIds,
    states.recentlyTickedIds,
    states.taskView,
  ]);
  const listedTaskGroups = useMemo(
    () =>
      (states.taskGroups ?? []).map((taskGroup) =>
        taskGroup.id === shownGroupTasks?.group.id
          ? { ...taskGroup, openTaskCount: shownGroupTasks.openCount }
          : taskGroup,
      ),
    [shownGroupTasks, states.taskGroups],
  );

  const selectedTaskGroup =
    (states.taskGroups ?? []).find((taskGroup) => taskGroup.id === states.selectedTaskGroupId) ??
    null;
  const selectedGroupAvailability =
    selectedTaskGroup === null
      ? null
      : describeGroupAvailability(selectedTaskGroup, now, calendarTimeZone);
  const actionsTargetGroup =
    (states.taskGroups ?? []).find((taskGroup) => taskGroup.id === states.actionsTargetGroupId) ??
    null;

  const newGroupDialog = (
    <GroupFormDialog
      dialogId={NEW_GROUP_DIALOG_ID}
      title="New group"
      description="A list of tasks, like a project or a day."
      submitLabel="Create group"
      initialName=""
      initialShows={null}
      initialUnchecks={null}
      firstDate={todayDate}
      isSubmitting={states.submittingDialogId === NEW_GROUP_DIALOG_ID}
      onSubmit={(submitEvent) => void events.handleSubmitNewGroup(submitEvent)}
    />
  );
  const importGroupDialog = (
    <ImportGroupDialog
      id={IMPORT_GROUP_DIALOG_ID}
      groupImportReading={states.groupImportReading}
      isSubmitting={states.submittingDialogId === IMPORT_GROUP_DIALOG_ID}
      onChooseFile={(chosenFile) => void events.handleChooseImportFile(chosenFile)}
      onSubmit={(submitEvent) => void events.handleSubmitImport(submitEvent)}
    />
  );
  const findRecord = (taskId: string | null) =>
    shownGroupTasks?.tasks.find((taskRecord) => taskRecord.id === taskId) ?? null;
  const childRecordsOf = (parentId: string | null) =>
    (shownGroupTasks?.tasks ?? []).filter((taskRecord) => taskRecord.parentId === parentId);
  const actionsTargetRecord = findRecord(states.actionsTargetTaskId);
  const taskActionsCard = actionsTargetRecord?.card ?? null;
  const groupActionsCard = actionsTargetGroup?.card ?? null;
  const movingRecord = findRecord(states.movingTaskId);
  const detailsRecord = findRecord(states.detailsTaskId);
  const isLastInList = (parentId: string | null, position: number) =>
    position >= childRecordsOf(parentId).length - 1;

  if (states.taskGroups === null) {
    if (states.pageLoadError === null) {
      return <TasksPageSkeleton isGroupListCollapsed={states.isGroupListCollapsed} />;
    }
    return (
      <div role="alert" className="mx-auto grid max-w-6xl gap-6">
        <EmptyState
          icon={<WifiOff />}
          title={states.pageLoadError.title}
          description={states.pageLoadError.description}
          action={
            <Button variant="secondary" onClick={() => void handleLoadPage()}>
              <RotateCw />
              Try again
            </Button>
          }
        />
      </div>
    );
  }

  if (states.taskGroups.length === 0) {
    return (
      <div className="mx-auto grid max-w-3xl gap-6">
        <PageHeader
          title="Tasks"
          description="Groups hold your tasks, nested as deep as you need."
        />
        <NoGroupsState newGroupDialogId={NEW_GROUP_DIALOG_ID} />
        {newGroupDialog}
        {importGroupDialog}
      </div>
    );
  }

  const isListBeside = isComputer && !states.isGroupListCollapsed;
  const shownGroupName = selectedTaskGroup?.name ?? 'Tasks';
  const isGroupLoading = shownGroupTasks === null && states.groupLoadError === null;
  const groupListProps = {
    taskGroups: listedTaskGroups,
    selectedTaskGroupId: states.selectedTaskGroupId,
    newGroupDialogId: NEW_GROUP_DIALOG_ID,
    importGroupDialogId: IMPORT_GROUP_DIALOG_ID,
    actionsMenuId: GROUP_ACTIONS_MENU_ID,
    now,
    timeZone: calendarTimeZone,
    isNotDueOpen: states.isNotDueOpen,
    isCollapsed: states.isGroupListCollapsed,
    isCollapsible: isComputer,
    onSetCollapsed: events.handleSetGroupListCollapsed,
    onSetNotDueOpen: events.handleSetNotDueOpen,
    onSelectTaskGroup: events.handleSelectTaskGroup,
    onOpenGroupActions: events.handleOpenGroupActions,
    onShowGroup: events.handleShowGroup,
  };

  return (
    <div className={tasksPageClassName(isListBeside)}>
      {isListBeside ? <TaskGroupList {...groupListProps} /> : null}
      <div className={TASKS_COLUMN_CLASS_NAME}>
        <TasksHeader
          title={
            isListBeside ? (
              <span className="block truncate">{shownGroupName}</span>
            ) : (
              <TaskGroupSwitcher title={shownGroupName} {...groupListProps} />
            )
          }
          taskGroup={selectedTaskGroup}
          groupTasks={shownGroupTasks}
          isLoading={isGroupLoading}
          availabilityNote={selectedGroupAvailability}
          now={now}
          todayDate={todayDate}
          actionsMenuId={GROUP_ACTIONS_MENU_ID}
          taskView={states.taskView}
          onChooseTaskView={events.handleChooseTaskView}
          onOpenGroupActions={events.handleOpenGroupActions}
          onShowGroup={events.handleShowGroup}
        />
        {selectedTaskGroup === null ? (
          <EmptyState
            icon={<CalendarClock />}
            title="Nothing due now"
            description="A group shows up here when it’s due. You can open any other one from the list."
          />
        ) : (
          <section aria-label="Tasks in this group" className={TASKS_CARD_CLASS_NAME}>
            <NewTaskField
              groupName={shownGroupName}
              onAddTask={(enteredName) => events.handleAddTask(enteredName, null)}
            />
            {states.groupLoadError !== null ? (
              <LoadFailed
                loadError={states.groupLoadError}
                className="px-3 py-4"
                onRetry={events.handleRetryGroup}
              />
            ) : shownGroupTasks === null ? (
              <LoadingStatus label="Loading tasks">
                <TaskRowsSkeleton />
              </LoadingStatus>
            ) : shownGroupTasks.tasks.length === 0 ? (
              <EmptyGroupState taskGroup={selectedTaskGroup} />
            ) : taskTree.length === 0 ? (
              <AllDoneState
                doneCount={shownGroupTasks.doneCount}
                onShowDoneTasks={() => events.handleChooseTaskView('all')}
              />
            ) : (
              <TaskTree
                tasks={taskTree}
                addingSubtaskToId={states.addingSubtaskToId}
                todayDate={todayDate}
                currentWallClock={wallClockInZone(now, calendarTimeZone)}
                runningListId={RUNNING_LIST_ID}
                actionsMenuId={TASK_ACTIONS_MENU_ID}
                highlightedTaskId={states.highlightedTaskId}
                detailsTaskId={detailsRecord?.id ?? null}
                onAddSubtask={(enteredName, parentTaskId) => {
                  events.handleAddTask(enteredName, parentTaskId);
                }}
                onCancelTaskEditor={events.handleCancelTaskEditor}
                onToggleTaskDone={events.handleToggleTaskDone}
                onToggleTaskExpanded={events.handleToggleTaskExpanded}
                onStartAddingSubtask={events.handleStartAddingSubtask}
                onOpenTaskDetails={events.handleOpenTaskDetails}
                onOpenTaskActions={events.handleOpenTaskActions}
                onDropTask={events.handleDropTask}
                onStartTask={handleStartTask}
              />
            )}
          </section>
        )}
      </div>
      {detailsRecord === null || shownGroupTasks === null ? null : (
        <TaskItemPanel
          task={detailsRecord}
          groupTasks={shownGroupTasks}
          isRunning={runningSourceIds.has(detailsRecord.id)}
          isLastInList={isLastInList(detailsRecord.parentId, detailsRecord.position)}
          saveError={states.detailsError}
          calendarTimeZone={calendarTimeZone}
          now={now}
          onClose={events.handleCloseTaskDetails}
          onSaveName={(taskId, enteredName) =>
            events.handleSaveTaskName(taskId, enteredName, runningSourceIds.has(taskId))
          }
          onSaveEstimate={events.handleSaveTaskEstimate}
          onSavePlanning={events.handleSaveTaskPlanning}
          onSavePlanBetween={events.handleSavePlanBetween}
          onToggleDone={events.handleToggleTaskDone}
          onStart={handleStartTask}
          onAddStep={events.handleAddTask}
          onOpenStep={events.handleOpenTaskDetails}
          onMoveBy={events.handleMoveTaskBy}
          onMoveTo={events.handleOpenMoveDialog}
          onPutOnBoard={({ id, name }) =>
            putOnBoard.handleOpenPutOnBoard({ kind: 'task', id, name })
          }
          onTakeOffBoard={(cardId) => void takeOffBoard.handleTakeOffBoard(cardId)}
          onDelete={events.handleDeleteTask}
          onItemChanged={events.handleItemPlaced}
        />
      )}
      <RenameEventsDialog
        id={RENAME_TASK_EVENTS_DIALOG_ID}
        renameRequest={states.pendingTaskRename?.renameRequest ?? null}
        onAnswer={events.handleAnswerTaskRename}
      />
      <GroupActionsMenu
        menuId={GROUP_ACTIONS_MENU_ID}
        isHidden={actionsTargetGroup?.hidden ?? false}
        onOpenSettings={() => {
          hidePopover(GROUP_ACTIONS_MENU_ID);
          showPopover(GROUP_SETTINGS_DIALOG_ID);
        }}
        onHide={() => {
          hidePopover(GROUP_ACTIONS_MENU_ID);
          if (actionsTargetGroup !== null) events.handleHideGroup(actionsTargetGroup.id);
        }}
        onShow={() => {
          hidePopover(GROUP_ACTIONS_MENU_ID);
          if (actionsTargetGroup !== null) events.handleShowGroup(actionsTargetGroup.id);
        }}
        onPutOnBoard={
          actionsTargetGroup === null || actionsTargetGroup.card !== null
            ? null
            : () => {
                hidePopover(GROUP_ACTIONS_MENU_ID);
                putOnBoard.handleOpenPutOnBoard({
                  kind: 'group',
                  id: actionsTargetGroup.id,
                  name: actionsTargetGroup.name,
                });
              }
        }
        onTakeOffBoard={
          groupActionsCard === null || groupActionsCard.isArchived
            ? null
            : () => {
                hidePopover(GROUP_ACTIONS_MENU_ID);
                void takeOffBoard.handleTakeOffBoard(groupActionsCard.id);
              }
        }
        onDelete={() => {
          hidePopover(GROUP_ACTIONS_MENU_ID);
          showPopover(DELETE_GROUP_DIALOG_ID);
        }}
      />
      <TaskActionsMenu
        menuId={TASK_ACTIONS_MENU_ID}
        isFirstInList={actionsTargetRecord === null || actionsTargetRecord.position === 0}
        isLastInList={
          actionsTargetRecord === null ||
          isLastInList(actionsTargetRecord.parentId, actionsTargetRecord.position)
        }
        onOpenDetails={() => {
          if (actionsTargetRecord !== null) events.handleOpenTaskDetails(actionsTargetRecord.id);
        }}
        onMoveUp={() => {
          if (actionsTargetRecord !== null) events.handleMoveTaskBy(actionsTargetRecord.id, -1);
        }}
        onMoveDown={() => {
          if (actionsTargetRecord !== null) events.handleMoveTaskBy(actionsTargetRecord.id, 1);
        }}
        onMoveTo={() => {
          if (actionsTargetRecord !== null) events.handleOpenMoveDialog(actionsTargetRecord.id);
        }}
        onPutOnBoard={
          actionsTargetRecord === null ||
          actionsTargetRecord.parentId !== null ||
          actionsTargetRecord.card !== null
            ? null
            : () => {
                hidePopover(TASK_ACTIONS_MENU_ID);
                putOnBoard.handleOpenPutOnBoard({
                  kind: 'task',
                  id: actionsTargetRecord.id,
                  name: actionsTargetRecord.name,
                });
              }
        }
        onTakeOffBoard={
          taskActionsCard === null || taskActionsCard.isArchived
            ? null
            : () => {
                hidePopover(TASK_ACTIONS_MENU_ID);
                void takeOffBoard.handleTakeOffBoard(taskActionsCard.id);
              }
        }
        onDelete={() => {
          if (actionsTargetRecord !== null) events.handleDeleteTask(actionsTargetRecord.id);
        }}
      />
      <MoveTaskDialog
        dialogId={MOVE_TASK_DIALOG_ID}
        taskName={movingRecord?.name ?? 'this task'}
        subtaskCount={
          movingRecord === null || shownGroupTasks === null
            ? 0
            : collectSubtreeIds(shownGroupTasks.tasks, movingRecord.id).size - 1
        }
        taskGroups={states.taskGroups.filter(
          (taskGroup) => !taskGroup.hidden || taskGroup.id === states.selectedTaskGroupId,
        )}
        chosenTaskGroupId={states.moveDialogGroupId}
        moveTargets={states.moveDialogTargets}
        targetsLoadError={states.moveTargetsLoadError}
        onChooseTaskGroup={(taskGroupId) => void events.handleChooseMoveGroup(taskGroupId)}
        onSubmit={events.handleSubmitMove}
      />
      <PutOnBoardDialog putOnBoard={putOnBoard} />
      <TakeOffBoardDialog takeOffBoard={takeOffBoard} />
      {newGroupDialog}
      {importGroupDialog}
      <GroupFormDialog
        key={`${actionsTargetGroup?.id ?? 'none'}-${actionsTargetGroup?.name ?? ''}`}
        dialogId={GROUP_SETTINGS_DIALOG_ID}
        title="Group settings"
        description="Rename it, and choose when it shows and unchecks."
        submitLabel="Save"
        initialName={actionsTargetGroup?.name ?? ''}
        initialShows={actionsTargetGroup?.shows ?? null}
        initialUnchecks={actionsTargetGroup?.unchecks ?? null}
        firstDate={todayDate}
        isSubmitting={states.submittingDialogId === GROUP_SETTINGS_DIALOG_ID}
        deleteDialogId={DELETE_GROUP_DIALOG_ID}
        onSubmit={(submitEvent) => void events.handleSubmitGroupSettings(submitEvent)}
      />
      <DeleteGroupDialog
        dialogId={DELETE_GROUP_DIALOG_ID}
        taskGroup={actionsTargetGroup}
        isSubmitting={states.submittingDialogId === DELETE_GROUP_DIALOG_ID}
        onConfirm={() => void events.handleConfirmDeleteGroup()}
      />
    </div>
  );
};

export default TasksPage;
