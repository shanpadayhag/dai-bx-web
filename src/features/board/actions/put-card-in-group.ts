import backendCardSource from '@/features/board/data_sources/backend/card-source';
import type CardDetailRecord from '@/features/board/entities/card-detail-record';

const putCardInGroup = (cardId: string, taskGroupId: string): Promise<CardDetailRecord> =>
  backendCardSource.putInGroup(cardId, taskGroupId);

export default putCardInGroup;
