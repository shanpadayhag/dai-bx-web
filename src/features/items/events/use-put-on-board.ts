import { useCallback, useRef, useState } from 'react';
import type AppError from '@/core/app-error';
import hidePopover, { showPopover } from '@/core/popover';
import reportAppError from '@/core/report-app-error';
import toAppError from '@/core/to-app-error';
import findBoard from '@/features/board/actions/find-board';
import findBoards from '@/features/board/actions/find-boards';
import putGroupOnBoard from '@/features/board/actions/put-group-on-board';
import putTaskOnBoard from '@/features/board/actions/put-task-on-board';
import localStorageBoardViewSource from '@/features/board/data_sources/local_storage/board-view-source';
import type Board from '@/features/board/entities/board';
import type BoardRecord from '@/features/board/entities/board-record';

const PUT_ON_BOARD_DIALOG_ID = 'put-on-board-dialog';

type PutOnBoardTarget = {
  kind: 'task' | 'group';
  id: string;
  name: string;
};

const usePutOnBoard = (onPutOnBoard: () => void) => {
  const [putTarget, setPutTarget] = useState<PutOnBoardTarget | null>(null);
  const [boards, setBoards] = useState<readonly Board[] | null>(null);
  const [chosenBoardId, setChosenBoardId] = useState<string | null>(null);
  const [chosenBoard, setChosenBoard] = useState<BoardRecord | null>(null);
  const [boardsLoadError, setBoardsLoadError] = useState<AppError | null>(null);
  const [isPutting, setIsPutting] = useState(false);
  const lastBoardLoadIdRef = useRef(0);

  const handleChooseBoard = useCallback(async (boardId: string) => {
    lastBoardLoadIdRef.current += 1;
    const boardLoadId = lastBoardLoadIdRef.current;
    setChosenBoardId(boardId);
    setChosenBoard(null);
    setBoardsLoadError(null);
    try {
      const loadedBoard = await findBoard(boardId);
      if (boardLoadId === lastBoardLoadIdRef.current) setChosenBoard(loadedBoard);
    } catch (loadError) {
      const boardError = toAppError(loadError);
      if (boardLoadId === lastBoardLoadIdRef.current) setBoardsLoadError(boardError);
    }
  }, []);

  const handleLoadBoards = useCallback(async () => {
    setBoards(null);
    setChosenBoard(null);
    setBoardsLoadError(null);
    try {
      const loadedBoards = await findBoards();
      setBoards(loadedBoards);
      const lastBoardId = localStorageBoardViewSource.findLastBoardId();
      const startingBoard =
        loadedBoards.find((board) => board.id === lastBoardId) ?? loadedBoards[0];
      if (startingBoard !== undefined) await handleChooseBoard(startingBoard.id);
    } catch (loadError) {
      setBoardsLoadError(toAppError(loadError));
    }
  }, [handleChooseBoard]);

  const handleOpenPutOnBoard = useCallback(
    (target: PutOnBoardTarget) => {
      setPutTarget(target);
      showPopover(PUT_ON_BOARD_DIALOG_ID);
      void handleLoadBoards();
    },
    [handleLoadBoards],
  );

  const handleSubmitPutOnBoard = useCallback(
    async (listId: string) => {
      if (putTarget === null) return;
      setIsPutting(true);
      try {
        await (putTarget.kind === 'task'
          ? putTaskOnBoard(putTarget.id, listId)
          : putGroupOnBoard(putTarget.id, listId));
        hidePopover(PUT_ON_BOARD_DIALOG_ID);
        onPutOnBoard();
      } catch (putError) {
        reportAppError(putError);
      } finally {
        setIsPutting(false);
      }
    },
    [onPutOnBoard, putTarget],
  );

  return {
    putTarget,
    boards,
    chosenBoardId,
    chosenBoard,
    boardsLoadError,
    isPutting,
    handleOpenPutOnBoard,
    handleLoadBoards,
    handleChooseBoard,
    handleSubmitPutOnBoard,
  };
};

export type PutOnBoard = ReturnType<typeof usePutOnBoard>;
export { PUT_ON_BOARD_DIALOG_ID };
export default usePutOnBoard;
