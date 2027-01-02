import { useCallback, useRef, type FormEvent } from 'react';
import { toast } from 'sonner';
import hidePopover from '@/core/popover';
import reportAppError from '@/core/report-app-error';
import toAppError from '@/core/to-app-error';
import addCardStep from '@/features/board/actions/add-card-step';
import archiveCard from '@/features/board/actions/archive-card';
import clearCardValue from '@/features/board/actions/clear-card-value';
import deleteCardSchedule from '@/features/board/actions/delete-card-schedule';
import findBoard from '@/features/board/actions/find-board';
import findCardDetail from '@/features/board/actions/find-card-detail';
import findCardHistory from '@/features/board/actions/find-card-history';
import findScheduleRuns, {
  SCHEDULE_RUNS_PAGE_SIZE,
} from '@/features/board/actions/find-schedule-runs';
import keepOnlyCard from '@/features/board/actions/keep-only-card';
import putCardInGroup from '@/features/board/actions/put-card-in-group';
import restoreCard from '@/features/board/actions/restore-card';
import runCardScheduleNow from '@/features/board/actions/run-card-schedule-now';
import saveCardSchedule, { readScheduleForm } from '@/features/board/actions/save-card-schedule';
import saveCardTriggers from '@/features/board/actions/save-card-triggers';
import setCardSchedulePaused from '@/features/board/actions/set-card-schedule-paused';
import setCardValue, { readCardValueInput } from '@/features/board/actions/set-card-value';
import updateCardNotes from '@/features/board/actions/update-card-notes';
import type { LocalBoardChange } from '@/features/board/entities/board-record-changes';
import type CardDetailRecord from '@/features/board/entities/card-detail-record';
import type CardPropertyValue from '@/features/board/entities/card-property-value';
import type CardSchedule from '@/features/board/entities/card-schedule';
import { cardScheduleFromRecord } from '@/features/board/entities/card-schedule';
import type CardTriggers from '@/features/board/entities/card-triggers';
import type { CardTriggerKind } from '@/features/board/entities/card-triggers';
import type LinkedTask from '@/features/board/entities/linked-task';
import type { BoardWrites } from '@/features/board/events/use-board-writes';
import findCategories from '@/features/categories/actions/find-categories';
import { countSteps, withStepDone, withStepName } from '@/features/items/entities/item-steps';
import type { CardItemStates } from '@/features/items/states/use-card-item-states';
import setTaskDone from '@/features/tasks/actions/set-task-done';
import updateTask from '@/features/tasks/actions/update-task';
import { useTracking } from '@/features/tracking/states/tracking-context';

const SCHEDULE_FORM_DIALOG_ID = 'card-schedule-form-dialog';
const SCHEDULE_BLOCK_CATEGORY_FIELD = `${SCHEDULE_FORM_DIALOG_ID}-field-block-category`;

type CardItemParams = {
  states: CardItemStates;
  boardWrites: BoardWrites;
  onItemChanged: () => void;
};

const toCardValue = (
  propertyId: string,
  cardValueInput: NonNullable<ReturnType<typeof readCardValueInput>>,
): CardPropertyValue => ({ propertyId, ...cardValueInput });

const useCardItem = ({ states, boardWrites, onItemChanged }: CardItemParams) => {
  const {
    openCardId,
    openCardDetail,
    openCardTriggers,
    cardHistoryPage,
    scheduleRunsPages,
    setOpenCardId,
    setOpenCardDetail,
    setCardLoadError,
    setOpenCardSchedules,
    setScheduleRunsPages,
    setScheduleCategories,
    setIsSavingSchedule,
    setOpenCardTriggers,
    setCardHistoryPage,
  } = states;
  const { shownBoard, runBoardWrite, takeAnsweredBoard, reloadShownBoard } = boardWrites;
  const { handleReloadTracking } = useTracking();
  const lastCardLoadIdRef = useRef(0);
  const lastHistoryLoadIdRef = useRef(0);
  const areCategoriesRequestedRef = useRef(false);

  const showCardDetail = useCallback(
    (loadedDetail: CardDetailRecord) => {
      setOpenCardDetail(loadedDetail);
      setOpenCardSchedules(loadedDetail.schedules.map(cardScheduleFromRecord));
      setOpenCardTriggers(loadedDetail.triggers);
    },
    [setOpenCardDetail, setOpenCardSchedules, setOpenCardTriggers],
  );

  const loadCardDetail = useCallback(
    async (cardId: string) => {
      lastCardLoadIdRef.current += 1;
      const cardLoadId = lastCardLoadIdRef.current;
      setCardLoadError(null);
      try {
        const loadedDetail = await findCardDetail(cardId);
        if (cardLoadId !== lastCardLoadIdRef.current) return;
        showCardDetail(loadedDetail);
      } catch (loadError) {
        const cardError = toAppError(loadError);
        if (cardLoadId === lastCardLoadIdRef.current) setCardLoadError(cardError);
      }
    },
    [setCardLoadError, showCardDetail],
  );

  const handleRetryCard = useCallback(() => {
    if (openCardId !== null) void loadCardDetail(openCardId);
  }, [loadCardDetail, openCardId]);

  const openCard = useCallback(
    async (cardId: string) => {
      lastHistoryLoadIdRef.current += 1;
      setOpenCardId(cardId);
      setOpenCardDetail(null);
      setOpenCardSchedules(null);
      setOpenCardTriggers(null);
      setCardHistoryPage(null);
      setScheduleRunsPages({});
      if (!areCategoriesRequestedRef.current) {
        areCategoriesRequestedRef.current = true;
        findCategories().then(setScheduleCategories, (loadError: unknown) => {
          areCategoriesRequestedRef.current = false;
          reportAppError(loadError);
        });
      }
      await loadCardDetail(cardId);
    },
    [
      loadCardDetail,
      setCardHistoryPage,
      setOpenCardDetail,
      setOpenCardId,
      setOpenCardSchedules,
      setOpenCardTriggers,
      setScheduleCategories,
      setScheduleRunsPages,
    ],
  );

  const closeCard = useCallback(() => {
    lastCardLoadIdRef.current += 1;
    lastHistoryLoadIdRef.current += 1;
    setOpenCardId(null);
    setOpenCardDetail(null);
  }, [setOpenCardDetail, setOpenCardId]);

  const replaceOpenSchedule = useCallback(
    (changedSchedule: CardSchedule) =>
      setOpenCardSchedules((currentSchedules) =>
        currentSchedules === null
          ? currentSchedules
          : currentSchedules.map((schedule) =>
              schedule.id === changedSchedule.id ? changedSchedule : schedule,
            ),
      ),
    [setOpenCardSchedules],
  );

  const handleLoadScheduleRuns = useCallback(
    async (scheduleId: string, olderThan: Date | null) => {
      setScheduleRunsPages((currentPages) => ({
        ...currentPages,
        [scheduleId]: {
          runs: olderThan === null ? [] : (currentPages[scheduleId]?.runs ?? []),
          hasOlderRuns: false,
          isLoading: true,
          loadError: null,
        },
      }));
      try {
        const loadedRuns = await findScheduleRuns(scheduleId, olderThan);
        setScheduleRunsPages((currentPages) => ({
          ...currentPages,
          [scheduleId]: {
            runs: [
              ...(olderThan === null ? [] : (currentPages[scheduleId]?.runs ?? [])),
              ...loadedRuns,
            ],
            hasOlderRuns: loadedRuns.length === SCHEDULE_RUNS_PAGE_SIZE,
            isLoading: false,
            loadError: null,
          },
        }));
      } catch (loadError) {
        const runsError = toAppError(loadError);
        const isFirstPage = olderThan === null;
        setScheduleRunsPages((currentPages) => ({
          ...currentPages,
          [scheduleId]: {
            runs: currentPages[scheduleId]?.runs ?? [],
            hasOlderRuns: !isFirstPage,
            isLoading: false,
            loadError: isFirstPage ? runsError : null,
          },
        }));
        if (!isFirstPage) reportAppError(runsError);
      }
    },
    [setScheduleRunsPages],
  );

  const handleSubmitSchedule = useCallback(
    async (scheduleId: string | null, submitEvent: FormEvent<HTMLFormElement>) => {
      submitEvent.preventDefault();
      if (openCardId === null) return;
      const scheduleInput = readScheduleForm(
        new FormData(submitEvent.currentTarget),
        SCHEDULE_BLOCK_CATEGORY_FIELD,
      );
      setIsSavingSchedule(true);
      try {
        setOpenCardSchedules(
          await saveCardSchedule({
            cardId: openCardId,
            scheduleId,
            scheduleInput,
            now: new Date(),
          }),
        );
        hidePopover(SCHEDULE_FORM_DIALOG_ID);
        await reloadShownBoard();
      } catch (saveError) {
        reportAppError(saveError);
      } finally {
        setIsSavingSchedule(false);
      }
    },
    [openCardId, reloadShownBoard, setIsSavingSchedule, setOpenCardSchedules],
  );

  const handleSetSchedulePaused = useCallback(
    async (scheduleId: string, isPaused: boolean) => {
      try {
        replaceOpenSchedule(await setCardSchedulePaused(scheduleId, isPaused));
        await reloadShownBoard();
      } catch (pauseError) {
        reportAppError(pauseError);
      }
    },
    [reloadShownBoard, replaceOpenSchedule],
  );

  const handleRunScheduleNow = useCallback(
    async (scheduleId: string) => {
      try {
        const ranSchedule = await runCardScheduleNow(scheduleId);
        replaceOpenSchedule(ranSchedule);
        handleReloadTracking();
        toast.success(`Moved to ${ranSchedule.targetListName ?? 'its column'}`, {
          description: 'It’s at the top of the column.',
        });
        await reloadShownBoard();
        if (scheduleRunsPages[scheduleId] !== undefined) {
          await handleLoadScheduleRuns(scheduleId, null);
        }
      } catch (runError) {
        reportAppError(runError);
      }
    },
    [
      handleLoadScheduleRuns,
      handleReloadTracking,
      reloadShownBoard,
      replaceOpenSchedule,
      scheduleRunsPages,
    ],
  );

  const handleDeleteSchedule = useCallback(
    async (scheduleId: string) => {
      try {
        setOpenCardSchedules(await deleteCardSchedule(scheduleId));
        await reloadShownBoard();
      } catch (deleteError) {
        reportAppError(deleteError);
      }
    },
    [reloadShownBoard, setOpenCardSchedules],
  );

  const handleEnterCardValue = useCallback(
    (cardId: string, propertyId: string, enteredValue: string) => {
      const valueProperty = shownBoard?.properties.find(
        (propertyRecord) => propertyRecord.id === propertyId,
      );
      const valueCard = shownBoard?.cards.find((cardRecord) => cardRecord.id === cardId);
      if (valueProperty === undefined || valueCard === undefined) return false;
      try {
        const cardValueInput = readCardValueInput(valueProperty.kind, enteredValue);
        if (cardValueInput !== null) {
          void runBoardWrite(
            { kind: 'setValue', cardId, cardValue: toCardValue(propertyId, cardValueInput) },
            () => setCardValue({ cardId, propertyId, cardValueInput }),
          );
          return true;
        }
        const hasValue = valueCard.values.some((cardValue) => cardValue.propertyId === propertyId);
        if (hasValue) {
          void runBoardWrite({ kind: 'clearValue', cardId, propertyId }, () =>
            clearCardValue({ cardId, propertyId }),
          );
        }
        return true;
      } catch (valueError) {
        reportAppError(valueError);
        return false;
      }
    },
    [runBoardWrite, shownBoard],
  );

  const handleSaveCardNotes = useCallback(
    async (cardId: string, notes: string) => {
      try {
        await updateCardNotes({ cardId, notes });
        setOpenCardDetail((currentDetail) =>
          currentDetail?.card.id === cardId ? { ...currentDetail, notes } : currentDetail,
        );
        return true;
      } catch (saveError) {
        reportAppError(saveError);
        return false;
      }
    },
    [setOpenCardDetail],
  );

  const handleLoadHistory = useCallback(
    async (olderThanMoveId: string | null) => {
      if (openCardId === null) return;
      lastHistoryLoadIdRef.current += 1;
      const historyLoadId = lastHistoryLoadIdRef.current;
      setCardHistoryPage((currentPage) => ({
        moves: olderThanMoveId === null ? [] : (currentPage?.moves ?? []),
        hasOlderMoves: false,
        isLoading: true,
        loadError: null,
      }));
      try {
        const loadedHistory = await findCardHistory(openCardId, olderThanMoveId);
        if (historyLoadId !== lastHistoryLoadIdRef.current) return;
        setCardHistoryPage((currentPage) => ({
          moves: [
            ...(olderThanMoveId === null ? [] : (currentPage?.moves ?? [])),
            ...loadedHistory.moves,
          ],
          hasOlderMoves: loadedHistory.hasOlderMoves,
          isLoading: false,
          loadError: null,
        }));
      } catch (loadError) {
        const historyError = toAppError(loadError);
        if (historyLoadId !== lastHistoryLoadIdRef.current) return;
        const isFirstPage = olderThanMoveId === null;
        setCardHistoryPage((currentPage) => ({
          moves: currentPage?.moves ?? [],
          hasOlderMoves: !isFirstPage,
          isLoading: false,
          loadError: isFirstPage ? historyError : null,
        }));
        if (!isFirstPage) reportAppError(historyError);
      }
    },
    [openCardId, setCardHistoryPage],
  );

  const refreshOpenCard = useCallback(
    async (cardId: string) => {
      if (cardId !== openCardId) return;
      lastCardLoadIdRef.current += 1;
      const cardLoadId = lastCardLoadIdRef.current;
      const loadedDetail = await findCardDetail(cardId);
      if (cardLoadId !== lastCardLoadIdRef.current) return;
      showCardDetail(loadedDetail);
      if (cardHistoryPage !== null) await handleLoadHistory(null);
    },
    [cardHistoryPage, handleLoadHistory, openCardId, showCardDetail],
  );

  const handleChangeTrigger = useCallback(
    async (triggerKind: CardTriggerKind, listId: string | null) => {
      if (openCardId === null || openCardTriggers === null) return;
      const chosenList = shownBoard?.lists.find((listRecord) => listRecord.id === listId);
      const chosenTriggers: CardTriggers = {
        ...openCardTriggers,
        [triggerKind]:
          chosenList === undefined ? null : { listId: chosenList.id, listName: chosenList.name },
      };
      setOpenCardTriggers(chosenTriggers);
      try {
        setOpenCardTriggers(await saveCardTriggers(openCardId, chosenTriggers));
      } catch (saveError) {
        setOpenCardTriggers(openCardTriggers);
        reportAppError(saveError);
      }
    },
    [openCardId, openCardTriggers, setOpenCardTriggers, shownBoard],
  );

  const handleSetCardArchived = useCallback(
    async (cardId: string, isArchived: boolean) => {
      try {
        if (isArchived) {
          await archiveCard(cardId);
          handleReloadTracking();
          await reloadShownBoard();
        } else {
          takeAnsweredBoard(await restoreCard(cardId));
        }
        await refreshOpenCard(cardId);
        onItemChanged();
      } catch (archiveError) {
        reportAppError(archiveError);
      }
    },
    [handleReloadTracking, onItemChanged, refreshOpenCard, reloadShownBoard, takeAnsweredBoard],
  );

  const refreshAfterItemWrite = useCallback(
    async (cardId: string) => {
      onItemChanged();
      try {
        await refreshOpenCard(cardId);
      } catch (loadError) {
        reportAppError(loadError);
      }
    },
    [onItemChanged, refreshOpenCard],
  );

  const sendTaskWrite = useCallback(
    async (
      boardId: string,
      localChange: LocalBoardChange,
      writeTask: () => Promise<unknown>,
    ): Promise<boolean> => {
      const answeredBoard = await runBoardWrite(localChange, async () => {
        await writeTask();
        return findBoard(boardId);
      });
      return answeredBoard !== null;
    },
    [runBoardWrite],
  );

  const handleToggleCardDone = useCallback(
    async (cardId: string, isDone: boolean) => {
      const tickedCard = shownBoard?.cards.find((cardRecord) => cardRecord.id === cardId);
      if (shownBoard === null || tickedCard === undefined || tickedCard.taskId === null) return;
      const { taskId } = tickedCard;
      const isSaved = await sendTaskWrite(
        shownBoard.board.id,
        { kind: 'setCardDone', cardId, isDone },
        () => setTaskDone({ taskId, isDone }),
      );
      if (!isSaved) return;
      if (isDone) handleReloadTracking();
      await refreshAfterItemWrite(cardId);
    },
    [handleReloadTracking, refreshAfterItemWrite, sendTaskWrite, shownBoard],
  );

  const changeSteps = useCallback(
    (cardId: string, changedSteps: LinkedTask[]) =>
      setOpenCardDetail((currentDetail) =>
        currentDetail?.card.id === cardId
          ? { ...currentDetail, linkedTasks: changedSteps }
          : currentDetail,
      ),
    [setOpenCardDetail],
  );

  const handleToggleStepDone = useCallback(
    async (stepId: string, isDone: boolean) => {
      if (shownBoard === null || openCardDetail === null) return;
      const cardId = openCardDetail.card.id;
      const previousSteps = openCardDetail.linkedTasks;
      const changedSteps = withStepDone(previousSteps, stepId, isDone);
      changeSteps(cardId, changedSteps);
      const isSaved = await sendTaskWrite(
        shownBoard.board.id,
        { kind: 'setCardSteps', cardId, ...countSteps(changedSteps) },
        () => setTaskDone({ taskId: stepId, isDone }),
      );
      if (!isSaved) {
        changeSteps(cardId, previousSteps);
        return;
      }
      if (isDone) handleReloadTracking();
      await refreshAfterItemWrite(cardId);
    },
    [
      changeSteps,
      handleReloadTracking,
      openCardDetail,
      refreshAfterItemWrite,
      sendTaskWrite,
      shownBoard,
    ],
  );

  const handleRenameStep = useCallback(
    async (stepId: string, stepName: string) => {
      if (openCardDetail === null) return;
      const cardId = openCardDetail.card.id;
      const previousSteps = openCardDetail.linkedTasks;
      changeSteps(cardId, withStepName(previousSteps, stepId, stepName));
      try {
        await updateTask({ taskId: stepId, taskChanges: { name: stepName } });
        onItemChanged();
      } catch (renameError) {
        changeSteps(cardId, previousSteps);
        reportAppError(renameError);
      }
    },
    [changeSteps, onItemChanged, openCardDetail],
  );

  const handleAddStep = useCallback(
    async (stepName: string): Promise<boolean> => {
      if (openCardId === null) return false;
      try {
        showCardDetail(await addCardStep(openCardId, stepName));
        onItemChanged();
        await reloadShownBoard();
        return true;
      } catch (addError) {
        reportAppError(addError);
        return false;
      }
    },
    [onItemChanged, openCardId, reloadShownBoard, showCardDetail],
  );

  const handlePutInGroup = useCallback(
    async (taskGroupId: string): Promise<boolean> => {
      if (openCardId === null) return false;
      try {
        showCardDetail(await putCardInGroup(openCardId, taskGroupId));
        onItemChanged();
        await reloadShownBoard();
        return true;
      } catch (groupError) {
        reportAppError(groupError);
        return false;
      }
    },
    [onItemChanged, openCardId, reloadShownBoard, showCardDetail],
  );

  const handleKeepOnlyCard = useCallback(async () => {
    if (openCardId === null) return;
    try {
      showCardDetail(await keepOnlyCard(openCardId));
      onItemChanged();
      await reloadShownBoard();
    } catch (keepError) {
      reportAppError(keepError);
    }
  }, [onItemChanged, openCardId, reloadShownBoard, showCardDetail]);

  return {
    openCard,
    closeCard,
    refreshOpenCard,
    handleRetryCard,
    handleEnterCardValue,
    handleSaveCardNotes,
    handleSubmitSchedule,
    handleSetSchedulePaused,
    handleRunScheduleNow,
    handleDeleteSchedule,
    handleLoadScheduleRuns,
    handleChangeTrigger,
    handleLoadHistory,
    handleSetCardArchived,
    handleToggleCardDone,
    handleToggleStepDone,
    handleRenameStep,
    handleAddStep,
    handlePutInGroup,
    handleKeepOnlyCard,
  };
};

export type CardItemEvents = ReturnType<typeof useCardItem>;
export { SCHEDULE_FORM_DIALOG_ID };
export default useCardItem;
