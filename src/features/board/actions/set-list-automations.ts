import backendBoardListSource from '@/features/board/data_sources/backend/board-list-source';
import type BoardRecord from '@/features/board/entities/board-record';
import type { BoardListRecord } from '@/features/board/entities/board-record';
import type ListAutomations from '@/features/board/entities/list-automations';

type SetListAutomationsParams = {
  listId: BoardListRecord['id'];
  listAutomations: Partial<ListAutomations>;
};

const setListAutomations = (params: SetListAutomationsParams): Promise<BoardRecord> =>
  backendBoardListSource.setAutomations(params.listId, params.listAutomations);

export default setListAutomations;
