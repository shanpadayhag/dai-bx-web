import backendCardSource, {
  type CardMoveTarget,
} from '@/features/board/data_sources/backend/card-source';
import type { BoardCardRecord, MovedCardRecord } from '@/features/board/entities/board-record';

type MoveCardParams = {
  cardId: BoardCardRecord['id'];
  moveTarget: CardMoveTarget;
};

const moveCard = (params: MoveCardParams): Promise<MovedCardRecord> =>
  backendCardSource.move(params.cardId, params.moveTarget);

export default moveCard;
