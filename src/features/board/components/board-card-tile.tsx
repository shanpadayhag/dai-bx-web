import { AlarmClock, CalendarClock, FolderOpen, ListChecks } from 'lucide-react';
import { useState } from 'react';
import joinClassNames from '@/core/class-names';
import CompletionCircle from '@/core/components/atoms/completion-circle';
import {
  DRAGGED_CARD_DATA_TYPE,
  isDragCarrying,
  isLeavingElement,
} from '@/features/board/components/board-drag';
import OptionChip from '@/features/board/components/option-chip';
import type BoardCard from '@/features/board/entities/board-card';
import type BoardProperty from '@/features/board/entities/board-property';
import { formatCardDue, isCardDueOverdue } from '@/features/board/entities/card-due';
import { formatScheduleMoment } from '@/features/board/entities/card-schedule';
import { nextMoveLabel } from '@/features/board/entities/next-move';
import { findChosenOptions } from '@/features/board/entities/chosen-options';

type BoardCardTileProps = {
  card: BoardCard;
  properties: readonly BoardProperty[];
  isPending: boolean;
  now: Date;
  calendarTimeZone: string;
  onOpenCard: (cardId: string) => void;
  onToggleDone: (cardId: string, isDone: boolean) => void;
  onDropCard: (draggedCardId: string) => void;
};

const BoardCardTile = ({
  card,
  properties,
  isPending,
  now,
  calendarTimeZone,
  onOpenCard,
  onToggleDone,
  onDropCard,
}: BoardCardTileProps) => {
  const [isDropTarget, setIsDropTarget] = useState(false);
  const chosenOptions = findChosenOptions(properties, card.values);
  const cardDue = card.dueDate === null ? null : { dueDate: card.dueDate, dueTime: card.dueTime };
  const isOverdue = cardDue !== null && !card.isDone && isCardDueOverdue(cardDue, now);
  const isTask = card.kind === 'task';
  const groupName = isTask ? card.groupName : null;
  const hasLinkedTasks = card.linkedTaskCount > 0;
  const { nextMove } = card;
  const nextMoveMoment =
    nextMove === null ? '' : formatScheduleMoment(nextMove.at, now, calendarTimeZone);
  const areLinkedTasksDone = hasLinkedTasks && card.doneLinkedTaskCount === card.linkedTaskCount;

  return (
    <div
      draggable={!isPending}
      onDragStart={(dragEvent) => {
        dragEvent.dataTransfer.setData(DRAGGED_CARD_DATA_TYPE, card.id);
        dragEvent.dataTransfer.effectAllowed = 'move';
      }}
      onDragOver={(dragEvent) => {
        if (!isDragCarrying(dragEvent, DRAGGED_CARD_DATA_TYPE)) return;
        dragEvent.preventDefault();
        dragEvent.stopPropagation();
        dragEvent.dataTransfer.dropEffect = 'move';
        setIsDropTarget(true);
      }}
      onDragLeave={(dragEvent) => {
        if (isLeavingElement(dragEvent)) setIsDropTarget(false);
      }}
      onDrop={(dropEvent) => {
        const draggedCardId = dropEvent.dataTransfer.getData(DRAGGED_CARD_DATA_TYPE);
        if (draggedCardId === '') return;
        dropEvent.preventDefault();
        dropEvent.stopPropagation();
        setIsDropTarget(false);
        onDropCard(draggedCardId);
      }}
      className={joinClassNames(
        'group/tile relative flex items-start rounded-xl border border-border bg-background shadow-soft transition-[border-color,box-shadow,opacity] duration-150 hover:border-border-strong hover:shadow-lift active:cursor-grabbing',
        isPending && 'opacity-60',
        isDropTarget &&
          'before:absolute before:inset-x-1 before:-top-[5px] before:h-0.5 before:rounded-full before:bg-primary',
      )}
    >
      {isTask ? (
        <CompletionCircle
          isDone={card.isDone}
          label={`Mark ${card.title} as done`}
          className="mt-1 ml-1 pointer-coarse:mt-0 pointer-coarse:ml-0"
          onToggle={() => onToggleDone(card.id, !card.isDone)}
        />
      ) : null}
      <button
        type="button"
        aria-disabled={isPending}
        onClick={() => onOpenCard(card.id)}
        className={joinClassNames(
          'grid min-w-0 flex-1 cursor-pointer gap-2 rounded-xl p-3 text-left focus-visible:ring-4 focus-visible:ring-primary/25 focus-visible:outline-none',
          isTask && 'pl-1 pointer-coarse:pl-0',
          isPending && 'cursor-default',
        )}
      >
        {chosenOptions.length > 0 ? (
          <span className="flex flex-wrap gap-1">
            {chosenOptions.map((chosenOption) => (
              <OptionChip
                key={chosenOption.option.id}
                propertyName={chosenOption.propertyName}
                option={chosenOption.option}
              />
            ))}
          </span>
        ) : null}
        <span
          className={joinClassNames(
            'text-sm leading-snug font-medium text-pretty wrap-anywhere',
            card.isDone
              ? 'text-muted-foreground line-through decoration-border-strong'
              : 'text-foreground',
          )}
        >
          {card.title}
        </span>
        {cardDue !== null || hasLinkedTasks || nextMove !== null || groupName !== null ? (
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground [&_svg]:size-3.5">
            {cardDue !== null ? (
              <span
                className={joinClassNames(
                  'inline-flex items-center gap-1 tabular-nums',
                  isOverdue && 'rounded-md bg-danger-soft px-1.5 py-0.5 font-medium text-danger',
                )}
              >
                <CalendarClock />
                {isOverdue ? <span className="sr-only">Overdue: </span> : null}
                {formatCardDue(cardDue, now)}
              </span>
            ) : null}
            {hasLinkedTasks ? (
              <span
                className={joinClassNames(
                  'inline-flex items-center gap-1 tabular-nums',
                  areLinkedTasksDone && 'text-success',
                )}
              >
                <ListChecks />
                <span className="sr-only">Tasks done: </span>
                {card.doneLinkedTaskCount}/{card.linkedTaskCount}
              </span>
            ) : null}
            {groupName === null ? null : (
              <span className="inline-flex min-w-0 items-center gap-1">
                <FolderOpen aria-hidden="true" className="shrink-0" />
                <span className="sr-only">Group: </span>
                <span className="truncate">{groupName}</span>
              </span>
            )}
            {nextMove === null ? null : (
              <span className="inline-flex items-center gap-1 tabular-nums">
                <AlarmClock aria-hidden="true" />
                <span className="sr-only">
                  Moves to {nextMove.listName} {nextMoveMoment}
                </span>
                <span
                  aria-hidden="true"
                  className="hidden group-hover/tile:inline group-has-focus-visible/tile:inline [@media(hover:none)]:inline"
                >
                  {nextMoveLabel(nextMove, now, calendarTimeZone)}
                </span>
              </span>
            )}
          </span>
        ) : null}
      </button>
    </div>
  );
};

export default BoardCardTile;
