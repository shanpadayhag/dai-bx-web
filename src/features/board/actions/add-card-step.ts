import backendCardSource from '@/features/board/data_sources/backend/card-source';
import type CardDetailRecord from '@/features/board/entities/card-detail-record';

const addCardStep = (cardId: string, stepName: string): Promise<CardDetailRecord> =>
  backendCardSource.addStep(cardId, stepName);

export default addCardStep;
