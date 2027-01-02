import backendCardSource from '@/features/board/data_sources/backend/card-source';
import type CardDetailRecord from '@/features/board/entities/card-detail-record';

const keepOnlyCard = (cardId: string): Promise<CardDetailRecord> =>
  backendCardSource.keepOnlyCard(cardId);

export default keepOnlyCard;
