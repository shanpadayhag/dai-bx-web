import BoardCard from '@/features/board/entities/board-card';
import type ListAutomations from '@/features/board/entities/list-automations';

type BoardList = ListAutomations & {
  id: string;
  name: string;
  archiveAfter: string | null;
  cards: BoardCard[];
};

export default BoardList;
