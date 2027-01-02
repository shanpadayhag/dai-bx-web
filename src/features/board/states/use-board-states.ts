import { useState } from 'react';
import type AppError from '@/core/app-error';
import type Board from '@/features/board/entities/board';
import type { ArchivedCardsPage } from '@/features/board/entities/card-archive';
import type { OptimisticBoard } from '@/features/board/entities/optimistic-board';
import type PendingCardRename from '@/features/board/entities/pending-card-rename';

const useBoardStates = () => {
  const [boards, setBoards] = useState<readonly Board[] | null>(null);
  const [pageLoadError, setPageLoadError] = useState<AppError | null>(null);
  const [boardLoadError, setBoardLoadError] = useState<AppError | null>(null);
  const [selectedBoardId, setSelectedBoardId] = useState<string | null>(null);
  const [optimisticBoard, setOptimisticBoard] = useState<OptimisticBoard | null>(null);
  const [submittingDialogId, setSubmittingDialogId] = useState<string | null>(null);
  const [composingListId, setComposingListId] = useState<string | null>(null);
  const [renameTargetListId, setRenameTargetListId] = useState<string | null>(null);
  const [deleteTargetListId, setDeleteTargetListId] = useState<string | null>(null);
  const [editingPropertyId, setEditingPropertyId] = useState<string | null>(null);
  const [deleteTargetPropertyId, setDeleteTargetPropertyId] = useState<string | null>(null);
  const [deleteTargetOptionId, setDeleteTargetOptionId] = useState<string | null>(null);
  const [archivedCardsLoadError, setArchivedCardsLoadError] = useState<AppError | null>(null);
  const [pendingCardRename, setPendingCardRename] = useState<PendingCardRename | null>(null);
  const [moveDialogListId, setMoveDialogListId] = useState<string | null>(null);
  const [addressedCardId, setAddressedCardId] = useState<string | null>(null);
  const [addressedArchivedCardId, setAddressedArchivedCardId] = useState<string | null>(null);
  const [highlightedArchivedCardId, setHighlightedArchivedCardId] = useState<string | null>(null);
  const [archivedCardsPage, setArchivedCardsPage] = useState<ArchivedCardsPage | null>(null);
  const [deleteTargetArchivedCardId, setDeleteTargetArchivedCardId] = useState<string | null>(null);

  return {
    boards,
    setBoards,
    pageLoadError,
    setPageLoadError,
    boardLoadError,
    setBoardLoadError,
    selectedBoardId,
    setSelectedBoardId,
    optimisticBoard,
    setOptimisticBoard,
    submittingDialogId,
    setSubmittingDialogId,
    composingListId,
    setComposingListId,
    renameTargetListId,
    setRenameTargetListId,
    deleteTargetListId,
    setDeleteTargetListId,
    editingPropertyId,
    setEditingPropertyId,
    deleteTargetPropertyId,
    setDeleteTargetPropertyId,
    deleteTargetOptionId,
    setDeleteTargetOptionId,
    archivedCardsLoadError,
    setArchivedCardsLoadError,
    pendingCardRename,
    setPendingCardRename,
    moveDialogListId,
    setMoveDialogListId,
    addressedCardId,
    setAddressedCardId,
    addressedArchivedCardId,
    setAddressedArchivedCardId,
    highlightedArchivedCardId,
    setHighlightedArchivedCardId,
    archivedCardsPage,
    setArchivedCardsPage,
    deleteTargetArchivedCardId,
    setDeleteTargetArchivedCardId,
  };
};

export default useBoardStates;
