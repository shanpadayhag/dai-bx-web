import type AppError from '@/core/app-error';
import type CardMove from '@/features/board/entities/card-move';

type CardHistoryPage = {
  moves: readonly CardMove[];
  hasOlderMoves: boolean;
  isLoading: boolean;
  loadError: AppError | null;
};

export default CardHistoryPage;
