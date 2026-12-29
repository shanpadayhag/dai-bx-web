import backendCardSource from '@/features/board/data_sources/backend/card-source';
import type BoardRecord from '@/features/board/entities/board-record';
import type { BoardCardRecord } from '@/features/board/entities/board-record';
import type MoveEffects from '@/features/board/entities/move-effects';

type UndoCardMoveParams = {
  cardId: BoardCardRecord['id'];
  moveId: MoveEffects['moveId'];
};

const undoCardMove = (params: UndoCardMoveParams): Promise<BoardRecord> =>
  backendCardSource.undoMove(params.cardId, params.moveId);

export default undoCardMove;
