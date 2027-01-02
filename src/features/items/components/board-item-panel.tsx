import { useRef, type ReactNode } from 'react';
import reportAppError from '@/core/report-app-error';
import LoadFailed from '@/core/components/molecules/load-failed';
import useKeyboardInset from '@/core/use-keyboard-inset';
import type BoardList from '@/features/board/entities/board-list';
import type BoardProperty from '@/features/board/entities/board-property';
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
import type { OpenItem } from '@/features/items/entities/open-item';
import type { CardItemEvents } from '@/features/items/events/use-card-item';
import useItemPlanning from '@/features/items/events/use-item-planning';
import type { CardItemStates } from '@/features/items/states/use-card-item-states';
import { readEstimateMinutes, readPlanBetween } from '@/features/tasks/entities/task-field-changes';
import type TaskFieldChanges from '@/features/tasks/entities/task-field-changes';

const ITEM_MENU_ID = 'board-item-menu';

type BoardItemCallbacks = {
  onClose: () => void;
  onRename: (cardId: string, cardTitle: string) => void;
  onChangeDue: (cardId: string, dueDate: string | null, dueTime: string | null) => void;
  onStart: (cardId: string) => void;
  onOpenMove: () => void;
  onTakeOffBoard: (cardId: string) => void;
  onPutInGroup: () => void;
  onSetArchived: (cardId: string, isArchived: boolean) => void;
  onOpenDelete: () => void;
  onOpenStep: (path: string) => void;
  onItemChanged: () => void;
};

type BoardItemContentProps = BoardItemCallbacks & {
  openItem: OpenItem;
  boardName: string;
  lists: readonly BoardList[];
  properties: readonly BoardProperty[];
  states: CardItemStates;
  events: CardItemEvents;
  isRunning: boolean;
  calendarTimeZone: string;
  now: Date;
};

type BoardItemPanelProps = Omit<BoardItemContentProps, 'openItem'> & {
  dialogId: string;
  openItem: OpenItem | null;
  children: ReactNode;
};

const tasksPath = (groupId: string, taskId: string | null) =>
  `/tasks?group=${groupId}${taskId === null ? '' : `&task=${taskId}`}`;

const BoardItemContent = ({
  openItem,
  boardName,
  lists,
  properties,
  states,
  events,
  isRunning,
  calendarTimeZone,
  now,
  onClose,
  onRename,
  onChangeDue,
  onStart,
  onOpenMove,
  onTakeOffBoard,
  onPutInGroup,
  onSetArchived,
  onOpenDelete,
  onOpenStep,
  onItemChanged,
}: BoardItemContentProps) => {
  const { card, listName, notes, linkedTasks, isLoaded, cardArchive } = openItem;
  const loadError = isLoaded ? null : states.cardLoadError;
  const isOnBoard = cardArchive === null;
  const isTask = card.kind === 'task';
  const isLoneCard = card.kind === 'card';
  const isEmptyGroup = card.kind === 'group' && isLoaded && linkedTasks.length === 0;
  const { planningTask, planningLoadError, handleLoadPlanning, handleSavePlanning } =
    useItemPlanning({
      taskId: card.taskId,
      groupId: card.groupId,
      onItemChanged,
    });

  const savePlanningEntry = (readChanges: () => TaskFieldChanges) => {
    try {
      void handleSavePlanning(readChanges());
    } catch (entryError) {
      reportAppError(entryError);
    }
  };

  return (
    <>
      <ItemDetailsPanel
        header={
          <ItemHeader
            name={card.title}
            isDone={card.isDone}
            isRunning={isRunning}
            canStart={!card.isDone}
            menuId={ITEM_MENU_ID}
            onSaveName={(enteredName) => onRename(card.id, enteredName)}
            onToggleDone={
              isTask && isOnBoard
                ? (isDone) => void events.handleToggleCardDone(card.id, isDone)
                : null
            }
            onStart={() => onStart(card.id)}
            onClose={onClose}
          />
        }
        notice={
          cardArchive === null ? null : (
            <ItemArchivedNotice
              cardArchive={cardArchive}
              calendarTimeZone={calendarTimeZone}
              onRestore={() => onSetArchived(card.id, false)}
            />
          )
        }
        place={
          <ItemPlace
            group={
              card.groupId === null
                ? null
                : {
                    text: card.groupName ?? 'Its group',
                    href: tasksPath(card.groupId, card.taskId),
                  }
            }
            board={{ text: `${boardName} · ${listName}`, href: null }}
            onPutInGroup={isLoneCard ? onPutInGroup : null}
            onPutOnBoard={null}
          />
        }
        due={
          <ItemDue
            due={card.dueDate === null ? null : { date: card.dueDate, time: card.dueTime }}
            isDone={card.isDone}
            now={now}
            onChangeDue={(due) => onChangeDue(card.id, due?.date ?? null, due?.time ?? null)}
          />
        }
        properties={
          <ItemProperties
            properties={properties}
            values={card.values}
            onEnterValue={(propertyId, enteredValue) =>
              events.handleEnterCardValue(card.id, propertyId, enteredValue)
            }
          />
        }
        notes={
          loadError === null ? (
            <ItemNotes
              notes={isLoaded ? notes : null}
              onSaveNotes={(enteredNotes) => events.handleSaveCardNotes(card.id, enteredNotes)}
            />
          ) : (
            <LoadFailed loadError={loadError} onRetry={events.handleRetryCard} />
          )
        }
        steps={
          loadError === null ? (
            <ItemSteps
              steps={isLoaded ? linkedTasks : null}
              hint={isLoneCard ? 'The first step makes this card a group on the Tasks page.' : null}
              onToggleStep={(stepId, isDone) => void events.handleToggleStepDone(stepId, isDone)}
              onRenameStep={(stepId, stepName) => void events.handleRenameStep(stepId, stepName)}
              onOpenStep={(step) => onOpenStep(tasksPath(step.groupId, step.id))}
              onAddStep={events.handleAddStep}
            />
          ) : null
        }
        planning={
          isTask ? (
            <ItemPlanning
              task={planningTask}
              loadError={planningLoadError}
              onLoad={() => void handleLoadPlanning()}
              onSaveEstimate={(estimateText) =>
                savePlanningEntry(() => ({ estimateMinutes: readEstimateMinutes(estimateText) }))
              }
              onSavePlanning={(planningChanges) => void handleSavePlanning(planningChanges)}
              onSavePlanBetween={(windowStart, windowEnd) =>
                savePlanningEntry(() => ({ planBetween: readPlanBetween(windowStart, windowEnd) }))
              }
            />
          ) : null
        }
        automation={
          loadError === null ? (
            <ItemAutomation
              cardTitle={card.title}
              lists={lists}
              states={states}
              events={events}
              calendarTimeZone={calendarTimeZone}
              now={now}
            />
          ) : null
        }
        history={
          <ItemHistory
            historyPage={states.cardHistoryPage}
            calendarTimeZone={calendarTimeZone}
            onLoadHistory={(olderThanMoveId) => void events.handleLoadHistory(olderThanMoveId)}
          />
        }
      />
      <ItemMenu
        menuId={ITEM_MENU_ID}
        deleteLabel={isLoneCard ? 'Delete card' : `Delete ${card.kind} and card`}
        onMoveTo={isOnBoard ? onOpenMove : null}
        onPutInGroup={isLoneCard ? onPutInGroup : null}
        onTakeOffBoard={isOnBoard && !isLoneCard ? () => onTakeOffBoard(card.id) : null}
        onKeepOnlyCard={isEmptyGroup ? () => void events.handleKeepOnlyCard() : null}
        onArchive={isOnBoard ? () => onSetArchived(card.id, true) : null}
        onRestore={isOnBoard ? null : () => onSetArchived(card.id, false)}
        onDelete={onOpenDelete}
      />
    </>
  );
};

const BoardItemPanel = ({ dialogId, openItem, children, ...contentProps }: BoardItemPanelProps) => {
  const panelRef = useRef<HTMLDivElement>(null);
  useKeyboardInset(panelRef);

  return (
    <div
      ref={panelRef}
      id={dialogId}
      popover="auto"
      role="dialog"
      aria-label="Card details"
      className="item-dialog overflow-y-auto overscroll-contain bg-background text-foreground shadow-lift backdrop:bg-ink/40 backdrop:backdrop-blur-[2px]"
    >
      {openItem === null ? null : (
        <BoardItemContent key={openItem.card.id} openItem={openItem} {...contentProps} />
      )}
      {children}
    </div>
  );
};

export default BoardItemPanel;
