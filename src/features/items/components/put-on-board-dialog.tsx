import { KanbanSquare } from 'lucide-react';
import Button from '@/core/components/atoms/button';
import Select from '@/core/components/atoms/select';
import Skeleton from '@/core/components/atoms/skeleton';
import Field from '@/core/components/molecules/field';
import LoadFailed from '@/core/components/molecules/load-failed';
import LoadingStatus from '@/core/components/molecules/loading-status';
import PopoverPanel from '@/core/components/molecules/popover-panel';
import readFormText from '@/core/form-text';
import { PUT_ON_BOARD_DIALOG_ID, type PutOnBoard } from '@/features/items/events/use-put-on-board';

type PutOnBoardDialogProps = {
  putOnBoard: PutOnBoard;
};

const PlaceSkeleton = ({ label }: { label: string }) => (
  <LoadingStatus label={`Loading ${label.toLowerCase()}s`} className="grid gap-1.5">
    <p className="text-[13px] font-medium text-foreground">{label}</p>
    <Skeleton className="h-10 w-full rounded-[10px] pointer-coarse:h-11" />
  </LoadingStatus>
);

const PutOnBoardDialog = ({ putOnBoard }: PutOnBoardDialogProps) => {
  const { putTarget, boards, chosenBoardId, chosenBoard, boardsLoadError, isPutting } = putOnBoard;
  const targetName = putTarget?.name ?? 'this';
  const lists = [...(chosenBoard?.lists ?? [])].sort(
    (firstList, secondList) => firstList.position - secondList.position,
  );

  return (
    <PopoverPanel id={PUT_ON_BOARD_DIALOG_ID} label={`Put ${targetName} on the board`}>
      <form
        className="grid grid-cols-[minmax(0,1fr)] gap-5 p-5 sm:p-6"
        onSubmit={(submitEvent) => {
          submitEvent.preventDefault();
          const listId = readFormText(new FormData(submitEvent.currentTarget), 'listId');
          void putOnBoard.handleSubmitPutOnBoard(listId);
        }}
      >
        <div className="flex items-start gap-3">
          <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary-soft-foreground">
            <KanbanSquare className="size-5" />
          </span>
          <div className="grid min-w-0 gap-1">
            <h2 className="text-base font-semibold text-balance wrap-anywhere text-foreground">
              Put “{targetName}” on the board
            </h2>
            <p className="text-sm text-muted-foreground">
              {putTarget?.kind === 'group'
                ? 'The whole group becomes one card, and its tasks are the card’s steps.'
                : 'It stays on the Tasks page too. Both show the same thing.'}
            </p>
          </div>
        </div>
        {boardsLoadError !== null ? (
          <LoadFailed
            loadError={boardsLoadError}
            onRetry={() => void putOnBoard.handleLoadBoards()}
          />
        ) : boards === null ? (
          <PlaceSkeleton label="Board" />
        ) : boards.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            There’s no board yet. Make one on the Board page first.
          </p>
        ) : (
          <>
            <Field label="Board" htmlFor="put-on-board-board">
              <Select
                id="put-on-board-board"
                value={chosenBoardId ?? ''}
                onChange={(changeEvent) =>
                  void putOnBoard.handleChooseBoard(changeEvent.target.value)
                }
                className="pointer-coarse:h-11"
              >
                {boards.map((board) => (
                  <option key={board.id} value={board.id}>
                    {board.name}
                  </option>
                ))}
              </Select>
            </Field>
            {chosenBoard === null ? (
              <PlaceSkeleton label="Column" />
            ) : lists.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                This board has no columns yet. Add one on the Board page first.
              </p>
            ) : (
              <Field label="Column" htmlFor="put-on-board-column">
                <Select
                  key={chosenBoard.board.id}
                  id="put-on-board-column"
                  name="listId"
                  className="pointer-coarse:h-11"
                >
                  {lists.map((list) => (
                    <option key={list.id} value={list.id}>
                      {list.name}
                    </option>
                  ))}
                </Select>
              </Field>
            )}
          </>
        )}
        <div className="flex justify-end gap-2">
          <Button
            variant="ghost"
            className="pointer-coarse:h-11"
            popoverTarget={PUT_ON_BOARD_DIALOG_ID}
            popoverTargetAction="hide"
          >
            Cancel
          </Button>
          <Button
            type="submit"
            className="pointer-coarse:h-11"
            disabled={lists.length === 0 || isPutting}
            aria-busy={isPutting}
          >
            Put on the board
          </Button>
        </div>
      </form>
    </PopoverPanel>
  );
};

export default PutOnBoardDialog;
