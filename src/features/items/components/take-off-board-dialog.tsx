import ConfirmDeleteDialog from '@/features/board/components/confirm-delete-dialog';
import {
  TAKE_OFF_BOARD_DIALOG_ID,
  type TakeOffBoard,
} from '@/features/items/events/use-take-off-board';

type TakeOffBoardDialogProps = {
  takeOffBoard: TakeOffBoard;
};

const TakeOffBoardDialog = ({ takeOffBoard }: TakeOffBoardDialogProps) => (
  <ConfirmDeleteDialog
    dialogId={TAKE_OFF_BOARD_DIALOG_ID}
    title={`Take “${takeOffBoard.pendingTakeOff?.cardTitle ?? 'this card'}” off the board?`}
    description={takeOffBoard.pendingTakeOff?.lossText ?? ''}
    confirmLabel="Take it off"
    onConfirm={takeOffBoard.handleConfirmTakeOff}
  />
);

export default TakeOffBoardDialog;
