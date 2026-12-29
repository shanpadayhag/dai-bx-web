import {
  describePastMoveEffects,
  type default as MoveEffects,
} from '@/features/board/entities/move-effects';

type CardMoveReason =
  | 'byHand'
  | 'schedule'
  | 'started'
  | 'finished'
  | 'archivedIdle'
  | 'archivedByHand'
  | 'restored'
  | 'undone';

type CardMove = {
  id: string;
  movedAt: Date;
  fromListName: string | null;
  toListName: string | null;
  reason: CardMoveReason;
  taskTitle: string | null;
  moveEffects: MoveEffects | null;
};

type CardMoveRecord = Omit<CardMove, 'movedAt'> & { movedAt: string };

type CardHistoryRecord = {
  moves: CardMoveRecord[];
  hasMore: boolean;
};

const cardMoveFromRecord = (cardMoveRecord: CardMoveRecord): CardMove => ({
  ...cardMoveRecord,
  movedAt: new Date(cardMoveRecord.movedAt),
});

const describeMoveReason = (cardMove: CardMove): string => {
  switch (cardMove.reason) {
    case 'byHand':
      return 'Moved by hand';
    case 'schedule':
      return 'Moved by a schedule';
    case 'started':
      return cardMove.taskTitle === null ? 'Started the card' : `Started “${cardMove.taskTitle}”`;
    case 'finished':
      return `Finished “${cardMove.taskTitle ?? 'its last task'}”`;
    case 'archivedIdle':
      return 'Archived, by idle';
    case 'archivedByHand':
      return 'Archived by hand';
    case 'restored':
      return 'Restored';
    case 'undone':
      return 'Undid the move';
  }
};

const describeCardMove = (cardMove: CardMove): string => {
  const moveReason = describeMoveReason(cardMove);
  return cardMove.moveEffects === null
    ? moveReason
    : `${moveReason} · ${describePastMoveEffects(cardMove.moveEffects)}`;
};

export type { CardHistoryRecord, CardMoveReason, CardMoveRecord };
export { cardMoveFromRecord, describeCardMove };
export default CardMove;
