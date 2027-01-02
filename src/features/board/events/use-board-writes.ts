import { useCallback, useMemo, useRef, type Dispatch, type SetStateAction } from 'react';
import reportAppError from '@/core/report-app-error';
import findBoard from '@/features/board/actions/find-board';
import type BoardRecord from '@/features/board/entities/board-record';
import type { LocalBoardChange } from '@/features/board/entities/board-record-changes';
import {
  confirmBoardWrite,
  failBoardWrite,
  startBoardWrite,
  visibleBoard,
  type OptimisticBoard,
} from '@/features/board/entities/optimistic-board';

type BoardWritesParams = {
  optimisticBoard: OptimisticBoard | null;
  setOptimisticBoard: Dispatch<SetStateAction<OptimisticBoard | null>>;
};

const useBoardWrites = ({ optimisticBoard, setOptimisticBoard }: BoardWritesParams) => {
  const lastWriteIdRef = useRef(0);
  const shownBoard = useMemo(
    () => (optimisticBoard === null ? null : visibleBoard(optimisticBoard)),
    [optimisticBoard],
  );
  const shownBoardId = shownBoard?.board.id ?? null;

  const runBoardWrite = useCallback(
    async <AnsweredBoard extends BoardRecord>(
      localChange: LocalBoardChange,
      sendWrite: () => Promise<AnsweredBoard>,
    ): Promise<AnsweredBoard | null> => {
      lastWriteIdRef.current += 1;
      const writeId = lastWriteIdRef.current;
      setOptimisticBoard((currentBoard) =>
        currentBoard === null ? currentBoard : startBoardWrite(currentBoard, writeId, localChange),
      );
      try {
        const answeredBoard = await sendWrite();
        setOptimisticBoard((currentBoard) =>
          currentBoard === null || currentBoard.confirmedBoard.board.id !== answeredBoard.board.id
            ? currentBoard
            : confirmBoardWrite(currentBoard, writeId, answeredBoard),
        );
        return answeredBoard;
      } catch (writeError) {
        setOptimisticBoard((currentBoard) =>
          currentBoard === null ? currentBoard : failBoardWrite(currentBoard, writeId),
        );
        reportAppError(writeError);
        return null;
      }
    },
    [setOptimisticBoard],
  );

  const takeAnsweredBoard = useCallback(
    (answeredBoard: BoardRecord) =>
      setOptimisticBoard((currentBoard) =>
        currentBoard === null || currentBoard.confirmedBoard.board.id !== answeredBoard.board.id
          ? currentBoard
          : { ...currentBoard, confirmedBoard: answeredBoard },
      ),
    [setOptimisticBoard],
  );

  const reloadShownBoard = useCallback(async () => {
    if (shownBoardId === null) return;
    try {
      takeAnsweredBoard(await findBoard(shownBoardId));
    } catch (loadError) {
      reportAppError(loadError);
    }
  }, [shownBoardId, takeAnsweredBoard]);

  return { shownBoard, runBoardWrite, takeAnsweredBoard, reloadShownBoard };
};

export type BoardWrites = ReturnType<typeof useBoardWrites>;
export default useBoardWrites;
