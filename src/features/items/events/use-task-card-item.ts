import { useCallback, useEffect, useRef, useState } from 'react';
import reportAppError from '@/core/report-app-error';
import toAppError from '@/core/to-app-error';
import findBoard from '@/features/board/actions/find-board';
import {
  startOptimisticBoard,
  type OptimisticBoard,
} from '@/features/board/entities/optimistic-board';
import useBoardWrites from '@/features/board/events/use-board-writes';
import openItemOf from '@/features/items/entities/open-item';
import useCardItem from '@/features/items/events/use-card-item';
import useCardItemStates from '@/features/items/states/use-card-item-states';
import type TaskCard from '@/features/tasks/entities/task-card';

const useTaskCardItem = (taskCard: TaskCard | null, onItemChanged: () => void) => {
  const cardId = taskCard?.id ?? null;
  const boardId = taskCard?.boardId ?? null;
  const listId = taskCard?.listId ?? null;
  const states = useCardItemStates();
  const [optimisticBoard, setOptimisticBoard] = useState<OptimisticBoard | null>(null);
  const boardWrites = useBoardWrites({ optimisticBoard, setOptimisticBoard });
  const events = useCardItem({ states, boardWrites, onItemChanged });
  const { openCard, refreshOpenCard } = events;
  const { reloadShownBoard } = boardWrites;
  const { setCardLoadError } = states;
  const loadedPlaceRef = useRef({ cardId, listId });

  const handleLoadTaskCard = useCallback(async () => {
    if (cardId === null || boardId === null) return;
    const openingCard = openCard(cardId);
    try {
      setOptimisticBoard(startOptimisticBoard(await findBoard(boardId)));
    } catch (loadError) {
      await openingCard;
      setCardLoadError(toAppError(loadError));
    }
  }, [boardId, cardId, openCard, setCardLoadError]);

  useEffect(() => {
    Promise.resolve().then(handleLoadTaskCard).catch(reportAppError);
  }, [handleLoadTaskCard]);

  useEffect(() => {
    const loadedPlace = loadedPlaceRef.current;
    loadedPlaceRef.current = { cardId, listId };
    if (cardId === null || loadedPlace.cardId !== cardId || loadedPlace.listId === listId) return;
    Promise.all([reloadShownBoard(), refreshOpenCard(cardId)]).catch(reportAppError);
  }, [cardId, listId, refreshOpenCard, reloadShownBoard]);

  return {
    states,
    events,
    handleLoadTaskCard,
    openItem:
      states.openCardId === cardId
        ? openItemOf(boardWrites.shownBoard, states.openCardId, states.openCardDetail)
        : null,
    boardContents: boardWrites.shownBoard,
  };
};

export default useTaskCardItem;
