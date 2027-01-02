import { useCallback, useState } from 'react';
import hidePopover, { showPopover } from '@/core/popover';
import reportAppError from '@/core/report-app-error';
import findCardDetail from '@/features/board/actions/find-card-detail';
import describeTakeOffLoss from '@/features/items/entities/take-off-loss';

const TAKE_OFF_BOARD_DIALOG_ID = 'take-off-board-dialog';

type PendingTakeOff = {
  cardId: string;
  cardTitle: string;
  lossText: string;
};

const useTakeOffBoard = (onTakeOffBoard: (cardId: string) => void) => {
  const [pendingTakeOff, setPendingTakeOff] = useState<PendingTakeOff | null>(null);

  const handleTakeOffBoard = useCallback(
    async (cardId: string) => {
      try {
        const cardDetail = await findCardDetail(cardId);
        const lossText = describeTakeOffLoss(cardDetail);
        if (lossText === null) {
          onTakeOffBoard(cardId);
          return;
        }
        setPendingTakeOff({ cardId, cardTitle: cardDetail.card.title, lossText });
        showPopover(TAKE_OFF_BOARD_DIALOG_ID);
      } catch (loadError) {
        reportAppError(loadError);
      }
    },
    [onTakeOffBoard],
  );

  const handleConfirmTakeOff = useCallback(() => {
    if (pendingTakeOff === null) return;
    hidePopover(TAKE_OFF_BOARD_DIALOG_ID);
    onTakeOffBoard(pendingTakeOff.cardId);
  }, [onTakeOffBoard, pendingTakeOff]);

  return { pendingTakeOff, handleTakeOffBoard, handleConfirmTakeOff };
};

export type TakeOffBoard = ReturnType<typeof useTakeOffBoard>;
export { TAKE_OFF_BOARD_DIALOG_ID };
export default useTakeOffBoard;
