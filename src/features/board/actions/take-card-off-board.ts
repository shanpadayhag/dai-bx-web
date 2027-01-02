import backendCardSource from '@/features/board/data_sources/backend/card-source';
import type BoardRecord from '@/features/board/entities/board-record';

const takeCardOffBoard = (cardId: string): Promise<BoardRecord> =>
  backendCardSource.takeOffBoard(cardId);

export default takeCardOffBoard;
