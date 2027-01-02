import backendCardSource from '@/features/board/data_sources/backend/card-source';
import type BoardRecord from '@/features/board/entities/board-record';

const putGroupOnBoard = (taskGroupId: string, listId: string): Promise<BoardRecord> =>
  backendCardSource.putTaskGroup(taskGroupId, listId);

export default putGroupOnBoard;
