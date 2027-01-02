import backendCardSource from '@/features/board/data_sources/backend/card-source';
import type BoardRecord from '@/features/board/entities/board-record';

const putTaskOnBoard = (taskId: string, listId: string): Promise<BoardRecord> =>
  backendCardSource.putTask(taskId, listId);

export default putTaskOnBoard;
