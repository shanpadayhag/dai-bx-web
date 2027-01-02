import { useMemo } from 'react';
import type AppError from '@/core/app-error';
import LoadFailed from '@/core/components/molecules/load-failed';
import { arrangeBoard } from '@/features/board/entities/board-arrangement';
import ItemArchivedNotice from '@/features/items/components/item-archived-notice';
import ItemAutomation from '@/features/items/components/item-automation';
import ItemDetailsPanel from '@/features/items/components/item-details-panel';
import ItemDue from '@/features/items/components/item-due';
import ItemHeader from '@/features/items/components/item-header';
import ItemHistory from '@/features/items/components/item-history';
import ItemMenu from '@/features/items/components/item-menu';
import ItemNotes from '@/features/items/components/item-notes';
import ItemPlace from '@/features/items/components/item-place';
import ItemPlanning from '@/features/items/components/item-planning';
import ItemProperties from '@/features/items/components/item-properties';
import ItemSteps from '@/features/items/components/item-steps';
import TaskItemFrame from '@/features/items/components/task-item-frame';
import { stepsUnderTask } from '@/features/items/entities/item-steps';
import useTaskCardItem from '@/features/items/events/use-task-card-item';
import type { GroupTasks } from '@/features/tasks/entities/group-tasks';
import { taskCardPath } from '@/features/tasks/entities/task-card';
import type { TaskPlanning } from '@/features/tasks/entities/task-planning';
import type TaskRecord from '@/features/tasks/entities/task-record';

const ITEM_MENU_ID = 'task-item-menu';

type TaskItemCallbacks = {
  onClose: () => void;
  onSaveName: (taskId: string, enteredName: string) => void;
  onSaveEstimate: (taskId: string, estimateText: string) => void;
  onSavePlanning: (taskId: string, planningChanges: Partial<TaskPlanning>) => void;
  onSavePlanBetween: (taskId: string, windowStart: string, windowEnd: string) => void;
  onToggleDone: (taskId: string, isDone: boolean) => void;
  onStart: (taskId: string) => void;
  onAddStep: (stepName: string, parentTaskId: string) => boolean;
  onOpenStep: (taskId: string) => void;
  onMoveBy: (taskId: string, positionStep: number) => void;
  onMoveTo: (taskId: string) => void;
  onPutOnBoard: (task: TaskRecord) => void;
  onTakeOffBoard: (cardId: string) => void;
  onDelete: (taskId: string) => void;
  onItemChanged: () => void;
};

type TaskItemPanelProps = TaskItemCallbacks & {
  task: TaskRecord;
  groupTasks: GroupTasks;
  isRunning: boolean;
  isLastInList: boolean;
  saveError: AppError | null;
  calendarTimeZone: string;
  now: Date;
};

const SaveErrorNotice = ({ saveError }: { saveError: AppError }) => (
  <div role="alert" className="grid gap-0.5 rounded-xl bg-danger-soft px-3 py-2.5 text-[13px]">
    <p className="font-medium text-danger">{saveError.title}</p>
    <p className="text-foreground">{saveError.description}</p>
  </div>
);

const TaskItemContent = ({
  task,
  groupTasks,
  isRunning,
  isLastInList,
  saveError,
  calendarTimeZone,
  now,
  onClose,
  onSaveName,
  onSaveEstimate,
  onSavePlanning,
  onSavePlanBetween,
  onToggleDone,
  onStart,
  onAddStep,
  onOpenStep,
  onMoveBy,
  onMoveTo,
  onPutOnBoard,
  onTakeOffBoard,
  onDelete,
  onItemChanged,
}: TaskItemPanelProps) => {
  const { states, events, openItem, boardContents, handleLoadTaskCard } = useTaskCardItem(
    task.card,
    onItemChanged,
  );
  const steps = useMemo(() => stepsUnderTask(groupTasks, task.id), [groupTasks, task.id]);
  const arrangedBoard = useMemo(
    () => (boardContents === null ? null : arrangeBoard(boardContents)),
    [boardContents],
  );
  const isTopLevel = task.parentId === null;
  const taskCard = task.card;
  const isCardLoaded = openItem?.isLoaded === true;
  const cardLoadError = isCardLoaded ? null : states.cardLoadError;
  const cardArchive = openItem?.cardArchive ?? null;
  const isCardShown = taskCard !== null && cardLoadError === null;

  return (
    <>
      <ItemDetailsPanel
        header={
          <ItemHeader
            name={task.name}
            isDone={task.isDone}
            isRunning={isRunning}
            canStart={isTopLevel && !task.isDone}
            menuId={ITEM_MENU_ID}
            onSaveName={(enteredName) => onSaveName(task.id, enteredName)}
            onToggleDone={(isDone) => onToggleDone(task.id, isDone)}
            onStart={() => onStart(task.id)}
            onClose={onClose}
          />
        }
        notice={
          <>
            {saveError === null ? null : <SaveErrorNotice saveError={saveError} />}
            {taskCard === null || cardArchive === null ? null : (
              <ItemArchivedNotice
                cardArchive={cardArchive}
                calendarTimeZone={calendarTimeZone}
                onRestore={() => void events.handleSetCardArchived(taskCard.id, false)}
              />
            )}
          </>
        }
        place={
          isTopLevel ? (
            <ItemPlace
              group={{ text: groupTasks.group.name, href: null }}
              board={
                taskCard === null
                  ? null
                  : {
                      text: `${taskCard.boardName} · ${taskCard.listName ?? 'Archived'}`,
                      href: taskCardPath(taskCard),
                    }
              }
              onPutInGroup={null}
              onPutOnBoard={() => onPutOnBoard(task)}
            />
          ) : null
        }
        due={
          isTopLevel ? (
            <ItemDue
              due={task.due}
              isDone={task.isDone}
              now={now}
              onChangeDue={(due) => onSavePlanning(task.id, { due })}
            />
          ) : null
        }
        properties={
          isCardShown ? (
            <ItemProperties
              properties={arrangedBoard?.properties ?? null}
              values={openItem?.card.values ?? []}
              onEnterValue={(propertyId, enteredValue) =>
                events.handleEnterCardValue(taskCard.id, propertyId, enteredValue)
              }
            />
          ) : null
        }
        notes={
          taskCard === null ? null : cardLoadError === null ? (
            <ItemNotes
              notes={isCardLoaded ? openItem.notes : null}
              onSaveNotes={(enteredNotes) => events.handleSaveCardNotes(taskCard.id, enteredNotes)}
            />
          ) : (
            <LoadFailed loadError={cardLoadError} onRetry={() => void handleLoadTaskCard()} />
          )
        }
        steps={
          <ItemSteps
            steps={steps}
            hint={null}
            onToggleStep={onToggleDone}
            onRenameStep={onSaveName}
            onOpenStep={(step) => onOpenStep(step.id)}
            onAddStep={(stepName) => onAddStep(stepName, task.id)}
          />
        }
        planning={
          <ItemPlanning
            task={task}
            loadError={null}
            onLoad={() => undefined}
            onSaveEstimate={(estimateText) => onSaveEstimate(task.id, estimateText)}
            onSavePlanning={(planningChanges) => onSavePlanning(task.id, planningChanges)}
            onSavePlanBetween={(windowStart, windowEnd) =>
              onSavePlanBetween(task.id, windowStart, windowEnd)
            }
          />
        }
        automation={
          isCardShown ? (
            <ItemAutomation
              cardTitle={task.name}
              lists={arrangedBoard?.lists ?? []}
              states={states}
              events={events}
              calendarTimeZone={calendarTimeZone}
              now={now}
            />
          ) : null
        }
        history={
          isCardShown ? (
            <ItemHistory
              historyPage={states.cardHistoryPage}
              calendarTimeZone={calendarTimeZone}
              onLoadHistory={(olderThanMoveId) => void events.handleLoadHistory(olderThanMoveId)}
            />
          ) : null
        }
      />
      <ItemMenu
        menuId={ITEM_MENU_ID}
        deleteLabel={taskCard === null ? 'Delete' : 'Delete task and card'}
        isFirst={task.position === 0}
        isLast={isLastInList}
        onMoveUp={() => onMoveBy(task.id, -1)}
        onMoveDown={() => onMoveBy(task.id, 1)}
        onMoveTo={() => onMoveTo(task.id)}
        onPutOnBoard={isTopLevel && taskCard === null ? () => onPutOnBoard(task) : null}
        onTakeOffBoard={
          taskCard === null || taskCard.isArchived ? null : () => onTakeOffBoard(taskCard.id)
        }
        onArchive={
          taskCard === null || taskCard.isArchived
            ? null
            : () => void events.handleSetCardArchived(taskCard.id, true)
        }
        onRestore={
          taskCard?.isArchived === true
            ? () => void events.handleSetCardArchived(taskCard.id, false)
            : null
        }
        onDelete={() => onDelete(task.id)}
      />
    </>
  );
};

const TaskItemPanel = (panelProps: TaskItemPanelProps) => (
  <TaskItemFrame
    taskId={panelProps.task.id}
    taskName={panelProps.task.name}
    onClose={panelProps.onClose}
  >
    <TaskItemContent key={panelProps.task.id} {...panelProps} />
  </TaskItemFrame>
);

export default TaskItemPanel;
