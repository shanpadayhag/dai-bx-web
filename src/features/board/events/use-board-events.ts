import { useRouter } from 'next/navigation';
import { useCallback, useRef, type FormEvent } from 'react';
import { toast } from 'sonner';
import AppError from '@/core/app-error';
import readFormText from '@/core/form-text';
import hidePopover, { showPopover } from '@/core/popover';
import { trackedEventCountOf, type RenameEventsAnswer } from '@/core/rename-events';
import reportAppError from '@/core/report-app-error';
import toAppError from '@/core/to-app-error';
import { announceTasksChanged } from '@/core/tasks-changed';
import reportMissingItem from '@/core/report-missing-item';
import createBoard, { readBoardName } from '@/features/board/actions/create-board';
import createBoardList, { readListName } from '@/features/board/actions/create-board-list';
import createBoardProperty, {
  readOptionName,
  readPropertyName,
  type NewPropertyEntry,
} from '@/features/board/actions/create-board-property';
import createCard, { readCardTitle } from '@/features/board/actions/create-card';
import createPropertyOption from '@/features/board/actions/create-property-option';
import deleteBoard from '@/features/board/actions/delete-board';
import deleteBoardList from '@/features/board/actions/delete-board-list';
import deleteBoardProperty from '@/features/board/actions/delete-board-property';
import deleteCard from '@/features/board/actions/delete-card';
import deletePropertyOption from '@/features/board/actions/delete-property-option';
import findBoard from '@/features/board/actions/find-board';
import findArchivedCards from '@/features/board/actions/find-archived-cards';
import findArchivedCardsThrough from '@/features/board/actions/find-archived-cards-through';
import findBoards from '@/features/board/actions/find-boards';
import findListForPlanning from '@/features/board/actions/find-list-for-planning';
import moveBoardList from '@/features/board/actions/move-board-list';
import moveBoardProperty from '@/features/board/actions/move-board-property';
import moveCard from '@/features/board/actions/move-card';
import movePropertyOption from '@/features/board/actions/move-property-option';
import renameBoard from '@/features/board/actions/rename-board';
import renameBoardList from '@/features/board/actions/rename-board-list';
import renameBoardProperty from '@/features/board/actions/rename-board-property';
import renameCard from '@/features/board/actions/rename-card';
import restoreCard from '@/features/board/actions/restore-card';
import setListArchiveAfter from '@/features/board/actions/set-list-archive-after';
import setListAutomations from '@/features/board/actions/set-list-automations';
import takeCardOffBoard from '@/features/board/actions/take-card-off-board';
import undoCardMove from '@/features/board/actions/undo-card-move';
import updateCardDue from '@/features/board/actions/update-card-due';
import updatePropertyOption from '@/features/board/actions/update-property-option';
import localStorageBoardViewSource from '@/features/board/data_sources/local_storage/board-view-source';
import type Board from '@/features/board/entities/board';
import { CARD_ON_ITS_OWN } from '@/features/board/entities/card-item';
import type BoardRecord from '@/features/board/entities/board-record';
import type { BoardCardRecord } from '@/features/board/entities/board-record';
import { startOptimisticBoard } from '@/features/board/entities/optimistic-board';
import {
  columnEntryFieldId,
  type ArchiveAfterSaving,
} from '@/features/board/components/board-columns-settings';
import type ListAutomations from '@/features/board/entities/list-automations';
import { describeMoveEffects } from '@/features/board/entities/move-effects';
import useBoardWrites from '@/features/board/events/use-board-writes';
import type useBoardStates from '@/features/board/states/use-board-states';
import useCardItem from '@/features/items/events/use-card-item';
import type { CardItemStates } from '@/features/items/states/use-card-item-states';
import { useTracking } from '@/features/tracking/states/tracking-context';

export const BOARD_SWITCHER_MENU_ID = 'board-switcher-menu';
export const NEW_BOARD_DIALOG_ID = 'new-board-dialog';
export const NEW_LIST_DIALOG_ID = 'new-list-dialog';
export const RENAME_LIST_DIALOG_ID = 'rename-list-dialog';
export const DELETE_LIST_DIALOG_ID = 'delete-list-dialog';
export const BOARD_SETTINGS_DIALOG_ID = 'board-settings-dialog';
export const DELETE_BOARD_DIALOG_ID = 'delete-board-dialog';
export const PROPERTY_FORM_DIALOG_ID = 'property-form-dialog';
export const NEW_PROPERTY_DIALOG_ID = 'new-property-dialog';
export const DELETE_PROPERTY_DIALOG_ID = 'delete-property-dialog';
export const DELETE_OPTION_DIALOG_ID = 'delete-option-dialog';
export const CARD_DETAIL_DIALOG_ID = 'card-detail-dialog';
export const MOVE_CARD_DIALOG_ID = 'move-card-dialog';
export const DELETE_CARD_DIALOG_ID = 'delete-card-dialog';
export const PENDING_CARD_ID_PREFIX = 'pending-card-';
export const RENAME_CARD_EVENTS_DIALOG_ID = 'rename-card-events-dialog';
export const ARCHIVED_CARDS_DIALOG_ID = 'archived-cards-dialog';
export const DELETE_ARCHIVED_CARD_DIALOG_ID = 'delete-archived-card-dialog';
const MOVE_MESSAGE_MILLIS = 10_000;
const BOARD_PATH = '/board';
const BOARD_QUERY_NAME = 'board';
const CARD_QUERY_NAME = 'card';
const ARCHIVED_CARD_QUERY_NAME = 'archived-card';

const boardPath = (boardId: string | null) =>
  boardId === null ? BOARD_PATH : `${BOARD_PATH}?${BOARD_QUERY_NAME}=${boardId}`;

const pickStartingBoardId = (boards: readonly Board[]) => {
  const isKnownBoard = (boardId: string | null) =>
    boardId !== null && boards.some((board) => board.id === boardId);
  const addressedBoardId = new URLSearchParams(window.location.search).get(BOARD_QUERY_NAME);
  if (isKnownBoard(addressedBoardId)) return addressedBoardId;
  const lastBoardId = localStorageBoardViewSource.findLastBoardId();
  if (isKnownBoard(lastBoardId)) return lastBoardId;
  return boards[0]?.id ?? null;
};

const writePlanningText = async (planningText: Promise<string>) => {
  if (typeof ClipboardItem === 'undefined' || typeof navigator.clipboard.write !== 'function') {
    await navigator.clipboard.writeText(await planningText);
    return;
  }
  await navigator.clipboard.write([
    new ClipboardItem({
      'text/plain': planningText.then((text) => new Blob([text], { type: 'text/plain' })),
    }),
  ]);
};

const byBoardName = (firstBoard: Board, secondBoard: Board) =>
  firstBoard.name.localeCompare(secondBoard.name, undefined, { sensitivity: 'base' });

const readNameForm = (submitEvent: FormEvent<HTMLFormElement>) =>
  readFormText(new FormData(submitEvent.currentTarget), 'name');

const useBoardEvents = (
  states: ReturnType<typeof useBoardStates>,
  cardItemStates: CardItemStates,
) => {
  const {
    boards,
    selectedBoardId,
    addressedCardId,
    addressedArchivedCardId,
    optimisticBoard,
    renameTargetListId,
    deleteTargetListId,
    deleteTargetPropertyId,
    deleteTargetOptionId,
    moveDialogListId,
    archivedCardsPage,
    setArchivedCardsPage,
    deleteTargetArchivedCardId,
    setDeleteTargetArchivedCardId,
    setBoards,
    setPageLoadError,
    setBoardLoadError,
    setAddressedCardId,
    setAddressedArchivedCardId,
    setHighlightedArchivedCardId,
    setSelectedBoardId,
    setOptimisticBoard,
    setSubmittingDialogId,
    setComposingListId,
    setRenameTargetListId,
    setDeleteTargetListId,
    setEditingPropertyId,
    setDeleteTargetPropertyId,
    setDeleteTargetOptionId,
    setArchivedCardsLoadError,
    setMoveDialogListId,
    pendingCardRename,
    setPendingCardRename,
  } = states;
  const router = useRouter();
  const { handleTrackingChanged } = useTracking();
  const isOwnTrackingChangeRef = useRef(false);
  const lastPendingCardIdRef = useRef(0);
  const lastBoardOpenIdRef = useRef(0);
  const boardWrites = useBoardWrites({ optimisticBoard, setOptimisticBoard });
  const { shownBoard, runBoardWrite, takeAnsweredBoard, reloadShownBoard } = boardWrites;
  const cardItem = useCardItem({
    states: cardItemStates,
    boardWrites,
    onItemChanged: announceTasksChanged,
  });
  const { openCard, closeCard, refreshOpenCard, handleSetCardArchived } = cardItem;
  const { openCardId, openCardDetail } = cardItemStates;

  const showBoard = useCallback(
    (boardRecord: BoardRecord) => {
      setSelectedBoardId(boardRecord.board.id);
      setOptimisticBoard(startOptimisticBoard(boardRecord));
      localStorageBoardViewSource.saveLastBoardId(boardRecord.board.id);
    },
    [setOptimisticBoard, setSelectedBoardId],
  );

  const openBoard = useCallback(
    async (boardId: string | null) => {
      lastBoardOpenIdRef.current += 1;
      const boardOpenId = lastBoardOpenIdRef.current;
      setBoardLoadError(null);
      setSelectedBoardId(boardId);
      setOptimisticBoard(null);
      setComposingListId(null);
      closeCard();
      setArchivedCardsPage(null);
      if (boardId === null) return;
      localStorageBoardViewSource.saveLastBoardId(boardId);
      try {
        const openedBoard = await findBoard(boardId);
        if (boardOpenId === lastBoardOpenIdRef.current) showBoard(openedBoard);
      } catch (loadError) {
        const boardError = toAppError(loadError);
        if (boardOpenId === lastBoardOpenIdRef.current) setBoardLoadError(boardError);
      }
    },
    [
      closeCard,
      setArchivedCardsPage,
      setBoardLoadError,
      setComposingListId,
      setOptimisticBoard,
      setSelectedBoardId,
      showBoard,
    ],
  );

  const handleLoadPage = useCallback(async () => {
    setPageLoadError(null);
    try {
      const loadedBoards = await findBoards();
      setBoards(loadedBoards);
      const addressSearch = new URLSearchParams(window.location.search);
      setAddressedCardId(addressSearch.get(CARD_QUERY_NAME));
      setAddressedArchivedCardId(addressSearch.get(ARCHIVED_CARD_QUERY_NAME));
      await openBoard(pickStartingBoardId(loadedBoards));
    } catch (pageError) {
      if (!(pageError instanceof AppError)) throw pageError;
      setPageLoadError(pageError);
    }
  }, [openBoard, setAddressedArchivedCardId, setAddressedCardId, setBoards, setPageLoadError]);

  const handleRetryBoard = useCallback(
    () => void openBoard(selectedBoardId),
    [openBoard, selectedBoardId],
  );

  const handleSelectBoard = useCallback(
    (boardId: string) => {
      hidePopover(BOARD_SWITCHER_MENU_ID);
      if (boardId === selectedBoardId) return;
      router.replace(boardPath(boardId), { scroll: false });
      void openBoard(boardId);
    },
    [openBoard, router, selectedBoardId],
  );

  const submitDialog = useCallback(
    async (dialogId: string, saveChange: () => Promise<void>) => {
      setSubmittingDialogId(dialogId);
      try {
        await saveChange();
        hidePopover(dialogId);
        return true;
      } catch (saveError) {
        reportAppError(saveError);
        return false;
      } finally {
        setSubmittingDialogId(null);
      }
    },
    [setSubmittingDialogId],
  );

  const handleSubmitNewBoard = useCallback(
    async (submitEvent: FormEvent<HTMLFormElement>) => {
      submitEvent.preventDefault();
      const newBoardForm = submitEvent.currentTarget;
      const enteredName = readNameForm(submitEvent);
      await submitDialog(NEW_BOARD_DIALOG_ID, async () => {
        const createdBoard = await createBoard({ boardName: enteredName });
        setBoards((currentBoards) =>
          [...(currentBoards ?? []), createdBoard.board].sort(byBoardName),
        );
        newBoardForm.reset();
        router.replace(boardPath(createdBoard.board.id), { scroll: false });
        setComposingListId(null);
        closeCard();
        showBoard(createdBoard);
      });
    },
    [closeCard, router, setBoards, setComposingListId, showBoard, submitDialog],
  );

  const handleSubmitNewList = useCallback(
    async (submitEvent: FormEvent<HTMLFormElement>) => {
      submitEvent.preventDefault();
      if (selectedBoardId === null) return;
      const newListForm = submitEvent.currentTarget;
      const enteredName = readNameForm(submitEvent);
      await submitDialog(NEW_LIST_DIALOG_ID, async () => {
        takeAnsweredBoard(
          await createBoardList({
            boardId: selectedBoardId,
            listName: enteredName,
          }),
        );
        newListForm.reset();
      });
    },
    [selectedBoardId, submitDialog, takeAnsweredBoard],
  );

  const handleSubmitBoardSettings = useCallback(
    async (submitEvent: FormEvent<HTMLFormElement>) => {
      submitEvent.preventDefault();
      if (shownBoard === null) return;
      const boardId = shownBoard.board.id;
      try {
        const boardName = readBoardName(readNameForm(submitEvent));
        hidePopover(BOARD_SETTINGS_DIALOG_ID);
        if (boardName === shownBoard.board.name) return;
        const renamedBoard = await runBoardWrite({ kind: 'renameBoard', boardName }, () =>
          renameBoard({ boardId, boardName }),
        );
        if (renamedBoard === null) return;
        setBoards((currentBoards) =>
          (currentBoards ?? [])
            .map((board) => (board.id === boardId ? { ...board, name: boardName } : board))
            .sort(byBoardName),
        );
      } catch (nameError) {
        reportAppError(nameError);
      }
    },
    [runBoardWrite, setBoards, shownBoard],
  );

  const handleConfirmDeleteBoard = useCallback(async () => {
    if (selectedBoardId === null) return;
    hidePopover(DELETE_BOARD_DIALOG_ID);
    hidePopover(BOARD_SETTINGS_DIALOG_ID);
    try {
      await deleteBoard(selectedBoardId);
    } catch (deleteError) {
      reportAppError(deleteError);
      return;
    }
    const remainingBoards = (boards ?? []).filter((board) => board.id !== selectedBoardId);
    const nextBoardId = remainingBoards[0]?.id ?? null;
    setBoards(remainingBoards);
    router.replace(boardPath(nextBoardId), { scroll: false });
    await openBoard(nextBoardId);
  }, [boards, openBoard, router, selectedBoardId, setBoards]);

  const handleSubmitNewProperty = useCallback(
    async (newPropertyEntry: NewPropertyEntry) => {
      if (selectedBoardId === null) return false;
      return submitDialog(NEW_PROPERTY_DIALOG_ID, async () => {
        takeAnsweredBoard(
          await createBoardProperty({ boardId: selectedBoardId, ...newPropertyEntry }),
        );
      });
    },
    [selectedBoardId, submitDialog, takeAnsweredBoard],
  );

  const handleStartEditProperty = useCallback(
    (propertyId: string) => setEditingPropertyId(propertyId),
    [setEditingPropertyId],
  );

  const handleRenameProperty = useCallback(
    (propertyId: string, enteredName: string) => {
      try {
        const propertyName = readPropertyName(enteredName);
        void runBoardWrite({ kind: 'renameProperty', propertyId, propertyName }, () =>
          renameBoardProperty({ propertyId, propertyName }),
        );
      } catch (nameError) {
        reportAppError(nameError);
      }
    },
    [runBoardWrite],
  );

  const handleMovePropertyBy = useCallback(
    (propertyId: string, positionStep: number) => {
      const movingProperty = shownBoard?.properties.find(
        (propertyRecord) => propertyRecord.id === propertyId,
      );
      if (movingProperty === undefined || shownBoard === null) return;
      const position = movingProperty.position + positionStep;
      if (position < 0 || position >= shownBoard.properties.length) return;
      void runBoardWrite({ kind: 'moveProperty', propertyId, position }, () =>
        moveBoardProperty({ propertyId, position }),
      );
    },
    [runBoardWrite, shownBoard],
  );

  const handleStartDeleteProperty = useCallback(
    (propertyId: string) => setDeleteTargetPropertyId(propertyId),
    [setDeleteTargetPropertyId],
  );

  const handleConfirmDeleteProperty = useCallback(() => {
    if (deleteTargetPropertyId === null) return;
    hidePopover(DELETE_PROPERTY_DIALOG_ID);
    setDeleteTargetPropertyId(null);
    void runBoardWrite({ kind: 'deleteProperty', propertyId: deleteTargetPropertyId }, () =>
      deleteBoardProperty(deleteTargetPropertyId),
    );
  }, [deleteTargetPropertyId, runBoardWrite, setDeleteTargetPropertyId]);

  const handleAddOption = useCallback(
    async (propertyId: string, enteredName: string) => {
      try {
        takeAnsweredBoard(await createPropertyOption({ propertyId, optionName: enteredName }));
        return true;
      } catch (addError) {
        reportAppError(addError);
        return false;
      }
    },
    [takeAnsweredBoard],
  );

  const handleRenameOption = useCallback(
    (optionId: string, enteredName: string) => {
      try {
        const optionName = readOptionName(enteredName);
        void runBoardWrite({ kind: 'updateOption', optionId, optionName }, () =>
          updatePropertyOption({ optionId, optionName }),
        );
      } catch (nameError) {
        reportAppError(nameError);
      }
    },
    [runBoardWrite],
  );

  const handleChooseOptionColor = useCallback(
    (optionId: string, color: string | null) =>
      void runBoardWrite({ kind: 'updateOption', optionId, color }, () =>
        updatePropertyOption({ optionId, color }),
      ),
    [runBoardWrite],
  );

  const handleMoveOptionBy = useCallback(
    (optionId: string, positionStep: number) => {
      const owningProperty = shownBoard?.properties.find((propertyRecord) =>
        propertyRecord.options.some((optionRecord) => optionRecord.id === optionId),
      );
      const movingOption = owningProperty?.options.find(
        (optionRecord) => optionRecord.id === optionId,
      );
      if (owningProperty === undefined || movingOption === undefined) return;
      const position = movingOption.position + positionStep;
      if (position < 0 || position >= owningProperty.options.length) return;
      void runBoardWrite({ kind: 'moveOption', optionId, position }, () =>
        movePropertyOption({ optionId, position }),
      );
    },
    [runBoardWrite, shownBoard],
  );

  const handleStartDeleteOption = useCallback(
    (optionId: string) => setDeleteTargetOptionId(optionId),
    [setDeleteTargetOptionId],
  );

  const handleConfirmDeleteOption = useCallback(() => {
    if (deleteTargetOptionId === null) return;
    hidePopover(DELETE_OPTION_DIALOG_ID);
    setDeleteTargetOptionId(null);
    void runBoardWrite({ kind: 'deleteOption', optionId: deleteTargetOptionId }, () =>
      deletePropertyOption(deleteTargetOptionId),
    );
  }, [deleteTargetOptionId, runBoardWrite, setDeleteTargetOptionId]);

  const handleStartRenameList = useCallback(
    (listId: string) => setRenameTargetListId(listId),
    [setRenameTargetListId],
  );

  const handleSubmitRenameList = useCallback(
    (submitEvent: FormEvent<HTMLFormElement>) => {
      submitEvent.preventDefault();
      if (renameTargetListId === null) return;
      const enteredName = readNameForm(submitEvent);
      try {
        const listName = readListName(enteredName);
        hidePopover(RENAME_LIST_DIALOG_ID);
        void runBoardWrite({ kind: 'renameList', listId: renameTargetListId, listName }, () =>
          renameBoardList({ listId: renameTargetListId, listName }),
        );
      } catch (nameError) {
        reportAppError(nameError);
      }
    },
    [renameTargetListId, runBoardWrite],
  );

  const sendListMove = useCallback(
    (listId: string, position: number) =>
      void runBoardWrite({ kind: 'moveList', listId, position }, () =>
        moveBoardList({ listId, position }),
      ),
    [runBoardWrite],
  );

  const handleMoveListBy = useCallback(
    (listId: string, positionStep: number) => {
      const movingList = shownBoard?.lists.find((listRecord) => listRecord.id === listId);
      if (movingList === undefined || shownBoard === null) return;
      const targetPosition = movingList.position + positionStep;
      if (targetPosition < 0 || targetPosition >= shownBoard.lists.length) return;
      sendListMove(listId, targetPosition);
    },
    [sendListMove, shownBoard],
  );

  const handleDropList = useCallback(
    (draggedListId: string, targetListId: string) => {
      if (draggedListId === targetListId) return;
      const targetList = shownBoard?.lists.find((listRecord) => listRecord.id === targetListId);
      if (targetList === undefined) return;
      sendListMove(draggedListId, targetList.position);
    },
    [sendListMove, shownBoard],
  );

  const handleStartDeleteList = useCallback(
    (listId: string) => setDeleteTargetListId(listId),
    [setDeleteTargetListId],
  );

  const handleConfirmDeleteList = useCallback(() => {
    if (deleteTargetListId === null) return;
    hidePopover(DELETE_LIST_DIALOG_ID);
    setDeleteTargetListId(null);
    setComposingListId((currentListId) =>
      currentListId === deleteTargetListId ? null : currentListId,
    );
    void runBoardWrite({ kind: 'deleteList', listId: deleteTargetListId }, () =>
      deleteBoardList(deleteTargetListId),
    );
  }, [deleteTargetListId, runBoardWrite, setComposingListId, setDeleteTargetListId]);

  const handleStartComposingCard = useCallback(
    (listId: string) => setComposingListId(listId),
    [setComposingListId],
  );

  const handleCancelComposingCard = useCallback(
    () => setComposingListId(null),
    [setComposingListId],
  );

  const handleAddCard = useCallback(
    (listId: string, enteredTitle: string) => {
      try {
        const cardTitle = readCardTitle(enteredTitle);
        lastPendingCardIdRef.current += 1;
        void runBoardWrite(
          {
            kind: 'addCard',
            cardRecord: {
              ...CARD_ON_ITS_OWN,
              id: `${PENDING_CARD_ID_PREFIX}${lastPendingCardIdRef.current}`,
              listId,
              position: 0,
              title: cardTitle,
              dueDate: null,
              dueTime: null,
              values: [],
              linkedTaskCount: 0,
              doneLinkedTaskCount: 0,
              nextMove: null,
            },
          },
          () => createCard({ listId, cardTitle }),
        );
        return true;
      } catch (titleError) {
        reportAppError(titleError);
        return false;
      }
    },
    [runBoardWrite],
  );

  const handleOpenCard = useCallback(
    async (cardId: string) => {
      if (cardId.startsWith(PENDING_CARD_ID_PREFIX)) return;
      showPopover(CARD_DETAIL_DIALOG_ID);
      await openCard(cardId);
    },
    [openCard],
  );

  const openAddressedArchivedCard = useCallback(
    async (boardId: string, archivedCardId: string) => {
      setArchivedCardsPage(null);
      showPopover(ARCHIVED_CARDS_DIALOG_ID);
      try {
        const loadedPage = await findArchivedCardsThrough(boardId, archivedCardId);
        setArchivedCardsPage(loadedPage);
        if (loadedPage.cards.some((archivedCard) => archivedCard.id === archivedCardId)) {
          setHighlightedArchivedCardId(archivedCardId);
          return;
        }
        hidePopover(ARCHIVED_CARDS_DIALOG_ID);
        reportMissingItem('card');
      } catch (loadError) {
        reportAppError(loadError);
      }
    },
    [setArchivedCardsPage, setHighlightedArchivedCardId],
  );

  const handleOpenAddressedCard = useCallback(() => {
    if (shownBoard === null) return;
    if (addressedCardId === null && addressedArchivedCardId === null) return;
    setAddressedCardId(null);
    setAddressedArchivedCardId(null);
    router.replace(boardPath(shownBoard.board.id), { scroll: false });
    if (addressedArchivedCardId !== null) {
      void openAddressedArchivedCard(shownBoard.board.id, addressedArchivedCardId);
      return;
    }
    if (addressedCardId === null) return;
    if (shownBoard.cards.some((cardRecord) => cardRecord.id === addressedCardId)) {
      void handleOpenCard(addressedCardId);
      return;
    }
    reportMissingItem('card');
  }, [
    addressedArchivedCardId,
    addressedCardId,
    handleOpenCard,
    openAddressedArchivedCard,
    router,
    setAddressedArchivedCardId,
    setAddressedCardId,
    shownBoard,
  ]);

  const handleClearArchivedHighlight = useCallback(
    () => setHighlightedArchivedCardId(null),
    [setHighlightedArchivedCardId],
  );

  const handleCopyListForPlanning = useCallback(async (listId: string) => {
    const planningText = findListForPlanning(listId);
    const exportError = planningText.then(
      () => null,
      (failedExportError: unknown) => failedExportError,
    );
    try {
      await writePlanningText(planningText);
      toast.success('List copied', { description: 'Paste it into your daily planning.' });
    } catch {
      const failedExportError = await exportError;
      if (failedExportError !== null) {
        reportAppError(failedExportError);
        return;
      }
      toast.error('Couldn’t copy', {
        description: 'Your browser blocked the clipboard. Try again.',
      });
    }
  }, []);

  const saveCardTitle = useCallback(
    async (cardId: string, cardTitle: string, renameEvents: boolean) => {
      const renamedBoard = await runBoardWrite(
        { kind: 'updateCard', cardId, title: cardTitle },
        () => renameCard({ cardId, cardTitle, renameEvents }),
      );
      if (renamedBoard !== null) announceTasksChanged();
    },
    [runBoardWrite],
  );

  const handleRenameCard = useCallback(
    (cardId: string, enteredTitle: string, isCardRunning: boolean) => {
      try {
        const cardTitle = readCardTitle(enteredTitle);
        const previousTitle = shownBoard?.cards.find(
          (cardRecord) => cardRecord.id === cardId,
        )?.title;
        const eventCount =
          openCardDetail?.card.id === cardId
            ? trackedEventCountOf(openCardDetail.trackedEventCount, isCardRunning)
            : 0;
        if (previousTitle !== undefined && eventCount > 0) {
          setPendingCardRename({
            cardId,
            cardTitle,
            renameRequest: { eventCount, previousName: previousTitle, nextName: cardTitle },
          });
          showPopover(RENAME_CARD_EVENTS_DIALOG_ID);
          return;
        }
        void saveCardTitle(cardId, cardTitle, false);
      } catch (titleError) {
        reportAppError(titleError);
      }
    },
    [openCardDetail, saveCardTitle, setPendingCardRename, shownBoard],
  );

  const handleAnswerCardRename = useCallback(
    (renameAnswer: RenameEventsAnswer) => {
      setPendingCardRename(null);
      if (pendingCardRename === null || renameAnswer === 'cancel') return;
      void saveCardTitle(
        pendingCardRename.cardId,
        pendingCardRename.cardTitle,
        renameAnswer === 'rename-all',
      );
    },
    [pendingCardRename, saveCardTitle, setPendingCardRename],
  );

  const handleChangeCardDue = useCallback(
    async (cardId: string, dueDate: string | null, dueTime: string | null) => {
      const keptDueTime = dueDate === null ? null : dueTime;
      const changedBoard = await runBoardWrite(
        { kind: 'updateCard', cardId, dueDate, dueTime: keptDueTime },
        () => updateCardDue({ cardId, dueDate, dueTime: keptDueTime }),
      );
      if (changedBoard !== null) announceTasksChanged();
    },
    [runBoardWrite],
  );

  const announceMoveEffects = useCallback(() => {
    isOwnTrackingChangeRef.current = true;
    handleTrackingChanged();
    announceTasksChanged();
  }, [handleTrackingChanged]);

  const undoMove = useCallback(
    async (movedCard: BoardCardRecord, moveId: string) => {
      const { id: cardId, listId, position } = movedCard;
      const restoredBoard = await runBoardWrite(
        { kind: 'moveCard', cardId, listId, position },
        () => undoCardMove({ cardId, moveId }),
      );
      if (restoredBoard !== null) announceMoveEffects();
    },
    [announceMoveEffects, runBoardWrite],
  );

  const sendCardMove = useCallback(
    async (movedCard: BoardCardRecord, listId: string, position: number) => {
      const cardId = movedCard.id;
      const movedBoard = await runBoardWrite({ kind: 'moveCard', cardId, listId, position }, () =>
        moveCard({ cardId, moveTarget: { listId, position } }),
      );
      if (movedBoard === null || movedBoard.moveEffects === null) return;
      const { moveEffects } = movedBoard;
      announceMoveEffects();
      toast(describeMoveEffects(moveEffects), {
        description: movedCard.title,
        duration: MOVE_MESSAGE_MILLIS,
        action: { label: 'Undo', onClick: () => void undoMove(movedCard, moveEffects.moveId) },
      });
    },
    [announceMoveEffects, runBoardWrite, undoMove],
  );

  const handleDropCard = useCallback(
    (draggedCardId: string, listId: string, position: number) => {
      if (draggedCardId.startsWith(PENDING_CARD_ID_PREFIX)) return;
      const draggedCard = shownBoard?.cards.find((cardRecord) => cardRecord.id === draggedCardId);
      if (draggedCard === undefined) return;
      const isSameList = draggedCard.listId === listId;
      const landingPosition =
        isSameList && draggedCard.position < position ? position - 1 : position;
      if (isSameList && draggedCard.position === landingPosition) return;
      void sendCardMove(draggedCard, listId, landingPosition);
    },
    [sendCardMove, shownBoard],
  );

  const handleOpenMoveCard = useCallback(() => {
    const openCard = shownBoard?.cards.find((cardRecord) => cardRecord.id === openCardId);
    if (openCard === undefined) return;
    setMoveDialogListId(openCard.listId);
  }, [openCardId, setMoveDialogListId, shownBoard]);

  const handleChooseMoveList = useCallback(
    (listId: string) => setMoveDialogListId(listId),
    [setMoveDialogListId],
  );

  const handleSubmitMoveCard = useCallback(
    (submitEvent: FormEvent<HTMLFormElement>) => {
      submitEvent.preventDefault();
      const movedCard = shownBoard?.cards.find((cardRecord) => cardRecord.id === openCardId);
      if (movedCard === undefined || moveDialogListId === null) return;
      const chosenPosition = Number(
        readFormText(new FormData(submitEvent.currentTarget), 'move-position'),
      );
      hidePopover(MOVE_CARD_DIALOG_ID);
      void sendCardMove(
        movedCard,
        moveDialogListId,
        Number.isInteger(chosenPosition) ? chosenPosition : 0,
      );
    },
    [moveDialogListId, openCardId, sendCardMove, shownBoard],
  );

  const handleCloseCard = useCallback(() => hidePopover(CARD_DETAIL_DIALOG_ID), []);

  const removeOpenCard = useCallback(
    async (cardId: string, sendWrite: () => Promise<BoardRecord>) => {
      hidePopover(CARD_DETAIL_DIALOG_ID);
      closeCard();
      const answeredBoard = await runBoardWrite({ kind: 'deleteCard', cardId }, sendWrite);
      if (answeredBoard !== null) announceTasksChanged();
    },
    [closeCard, runBoardWrite],
  );

  const handleConfirmDeleteCard = useCallback(() => {
    if (openCardId === null) return;
    hidePopover(DELETE_CARD_DIALOG_ID);
    void removeOpenCard(openCardId, () => deleteCard(openCardId));
  }, [openCardId, removeOpenCard]);

  const handleTakeCardOffBoard = useCallback(
    (cardId: string) => void removeOpenCard(cardId, () => takeCardOffBoard(cardId)),
    [removeOpenCard],
  );

  const handleSetOpenCardArchived = useCallback(
    async (cardId: string, isArchived: boolean) => {
      await handleSetCardArchived(cardId, isArchived);
      setArchivedCardsPage(null);
    },
    [handleSetCardArchived, setArchivedCardsPage],
  );

  const handleRefreshBoard = useCallback(async () => {
    await reloadShownBoard();
    if (openCardId === null) return;
    try {
      await refreshOpenCard(openCardId);
    } catch (loadError) {
      reportAppError(loadError);
    }
  }, [openCardId, refreshOpenCard, reloadShownBoard]);

  const handleReloadAfterTracking = useCallback(async () => {
    const isOwnTrackingChange = isOwnTrackingChangeRef.current;
    isOwnTrackingChangeRef.current = false;
    if (!isOwnTrackingChange) {
      await handleRefreshBoard();
      return;
    }
    if (openCardId === null) return;
    try {
      await refreshOpenCard(openCardId);
    } catch (loadError) {
      reportAppError(loadError);
    }
  }, [handleRefreshBoard, openCardId, refreshOpenCard]);

  const loadArchivedCards = useCallback(
    async (olderThanCardId: string | null) => {
      if (selectedBoardId === null) return;
      setArchivedCardsLoadError(null);
      try {
        const loadedPage = await findArchivedCards(selectedBoardId, olderThanCardId);
        setArchivedCardsPage((currentPage) => ({
          cards: [
            ...(olderThanCardId === null ? [] : (currentPage?.cards ?? [])),
            ...loadedPage.cards,
          ],
          hasOlderCards: loadedPage.hasOlderCards,
        }));
      } catch (loadError) {
        if (olderThanCardId === null) setArchivedCardsLoadError(toAppError(loadError));
        else reportAppError(loadError);
      }
    },
    [selectedBoardId, setArchivedCardsLoadError, setArchivedCardsPage],
  );

  const handleOpenArchivedCards = useCallback(() => {
    setArchivedCardsPage(null);
    void loadArchivedCards(null);
  }, [loadArchivedCards, setArchivedCardsPage]);

  const handleLoadOlderArchivedCards = useCallback(() => {
    const oldestCard = archivedCardsPage?.cards.at(-1);
    if (oldestCard !== undefined) void loadArchivedCards(oldestCard.id);
  }, [archivedCardsPage, loadArchivedCards]);

  const dropArchivedCard = useCallback(
    (cardId: string) =>
      setArchivedCardsPage((currentPage) =>
        currentPage === null
          ? currentPage
          : {
              ...currentPage,
              cards: currentPage.cards.filter((archivedCard) => archivedCard.id !== cardId),
            },
      ),
    [setArchivedCardsPage],
  );

  const handleRestoreArchivedCard = useCallback(
    async (cardId: string) => {
      try {
        takeAnsweredBoard(await restoreCard(cardId));
        dropArchivedCard(cardId);
        announceTasksChanged();
        await refreshOpenCard(cardId);
      } catch (restoreError) {
        reportAppError(restoreError);
      }
    },
    [dropArchivedCard, refreshOpenCard, takeAnsweredBoard],
  );

  const handleStartDeleteArchivedCard = useCallback(
    (cardId: string) => setDeleteTargetArchivedCardId(cardId),
    [setDeleteTargetArchivedCardId],
  );

  const handleConfirmDeleteArchivedCard = useCallback(async () => {
    if (deleteTargetArchivedCardId === null) return;
    const cardId = deleteTargetArchivedCardId;
    hidePopover(DELETE_ARCHIVED_CARD_DIALOG_ID);
    setDeleteTargetArchivedCardId(null);
    try {
      takeAnsweredBoard(await deleteCard(cardId));
      dropArchivedCard(cardId);
      announceTasksChanged();
    } catch (deleteError) {
      reportAppError(deleteError);
    }
  }, [
    deleteTargetArchivedCardId,
    dropArchivedCard,
    setDeleteTargetArchivedCardId,
    takeAnsweredBoard,
  ]);

  const handleSaveArchiveAfter = useCallback(
    async (listId: string, enteredText: string): Promise<ArchiveAfterSaving> => {
      try {
        const archiveAfterAnswer = await setListArchiveAfter(listId, enteredText);
        if ('hint' in archiveAfterAnswer) return { hint: archiveAfterAnswer.hint };
        takeAnsweredBoard(archiveAfterAnswer.boardRecord);
      } catch (saveError) {
        reportAppError(saveError);
      }
      return { hint: null };
    },
    [takeAnsweredBoard],
  );

  const handleChangeListAutomations = useCallback(
    (listId: string, listAutomations: Partial<ListAutomations>) =>
      void runBoardWrite({ kind: 'setListAutomations', listId, listAutomations }, () =>
        setListAutomations({ listId, listAutomations }),
      ),
    [runBoardWrite],
  );

  const handleOpenColumnSettings = useCallback((listId: string) => {
    showPopover(BOARD_SETTINGS_DIALOG_ID);
    const entryField = document.getElementById(columnEntryFieldId(listId));
    entryField?.closest('li')?.scrollIntoView?.({ block: 'start' });
    entryField?.focus({ preventScroll: true });
  }, []);

  return {
    shownBoard,
    cardItem,
    handleCloseCard,
    handleTakeCardOffBoard,
    handleSetOpenCardArchived,
    handleRefreshBoard,
    handleLoadPage,
    handleRetryBoard,
    handleSelectBoard,
    handleSubmitNewBoard,
    handleSubmitNewList,
    handleSubmitBoardSettings,
    handleConfirmDeleteBoard,
    handleSubmitNewProperty,
    handleStartEditProperty,
    handleRenameProperty,
    handleMovePropertyBy,
    handleStartDeleteProperty,
    handleConfirmDeleteProperty,
    handleAddOption,
    handleRenameOption,
    handleChooseOptionColor,
    handleMoveOptionBy,
    handleStartDeleteOption,
    handleConfirmDeleteOption,
    handleStartRenameList,
    handleSubmitRenameList,
    handleMoveListBy,
    handleDropList,
    handleStartDeleteList,
    handleConfirmDeleteList,
    handleStartComposingCard,
    handleCancelComposingCard,
    handleAddCard,
    handleOpenCard,
    handleOpenAddressedCard,
    handleClearArchivedHighlight,
    handleCopyListForPlanning,
    handleRenameCard,
    handleAnswerCardRename,
    handleChangeCardDue,
    handleDropCard,
    handleOpenMoveCard,
    handleChooseMoveList,
    handleSubmitMoveCard,
    handleConfirmDeleteCard,
    handleSaveArchiveAfter,
    handleChangeListAutomations,
    handleOpenColumnSettings,
    handleReloadAfterTracking,
    handleOpenArchivedCards,
    handleLoadOlderArchivedCards,
    handleRestoreArchivedCard,
    handleStartDeleteArchivedCard,
    handleConfirmDeleteArchivedCard,
  };
};

export default useBoardEvents;
