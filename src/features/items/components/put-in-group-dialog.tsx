import { FolderInput } from 'lucide-react';
import Button from '@/core/components/atoms/button';
import Select from '@/core/components/atoms/select';
import Skeleton from '@/core/components/atoms/skeleton';
import Field from '@/core/components/molecules/field';
import LoadFailed from '@/core/components/molecules/load-failed';
import LoadingStatus from '@/core/components/molecules/loading-status';
import PopoverPanel from '@/core/components/molecules/popover-panel';
import readFormText from '@/core/form-text';
import { PUT_IN_GROUP_DIALOG_ID, type PutInGroup } from '@/features/items/events/use-put-in-group';

type PutInGroupDialogProps = {
  cardTitle: string;
  putInGroup: PutInGroup;
};

const PutInGroupDialog = ({ cardTitle, putInGroup }: PutInGroupDialogProps) => {
  const { groupChoices, groupsLoadError, isPutting } = putInGroup;

  return (
    <PopoverPanel id={PUT_IN_GROUP_DIALOG_ID} label={`Put ${cardTitle} in a group`}>
      <form
        className="grid grid-cols-[minmax(0,1fr)] gap-5 p-5 sm:p-6"
        onSubmit={(submitEvent) => {
          submitEvent.preventDefault();
          const taskGroupId = readFormText(new FormData(submitEvent.currentTarget), 'groupId');
          void putInGroup.handleSubmitPutInGroup(taskGroupId);
        }}
      >
        <div className="flex items-start gap-3">
          <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary-soft-foreground">
            <FolderInput className="size-5" />
          </span>
          <div className="grid min-w-0 gap-1">
            <h2 className="text-base font-semibold text-balance wrap-anywhere text-foreground">
              Put “{cardTitle}” in a group
            </h2>
            <p className="text-sm text-muted-foreground">
              It becomes a task on the Tasks page, and stays here as this card.
            </p>
          </div>
        </div>
        {groupsLoadError !== null ? (
          <LoadFailed
            loadError={groupsLoadError}
            onRetry={() => void putInGroup.handleLoadGroups()}
          />
        ) : groupChoices === null ? (
          <LoadingStatus label="Loading your groups" className="grid gap-1.5">
            <p className="text-[13px] font-medium text-foreground">Group</p>
            <Skeleton className="h-10 w-full rounded-[10px] pointer-coarse:h-11" />
          </LoadingStatus>
        ) : groupChoices.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            There’s no group yet. Make one on the Tasks page first.
          </p>
        ) : (
          <Field label="Group" htmlFor="put-in-group-group">
            <Select id="put-in-group-group" name="groupId" className="pointer-coarse:h-11">
              {groupChoices.map((taskGroup) => (
                <option key={taskGroup.id} value={taskGroup.id}>
                  {taskGroup.name}
                </option>
              ))}
            </Select>
          </Field>
        )}
        <div className="flex justify-end gap-2">
          <Button
            variant="ghost"
            className="pointer-coarse:h-11"
            popoverTarget={PUT_IN_GROUP_DIALOG_ID}
            popoverTargetAction="hide"
          >
            Cancel
          </Button>
          <Button
            type="submit"
            className="pointer-coarse:h-11"
            disabled={groupChoices === null || groupChoices.length === 0 || isPutting}
            aria-busy={isPutting}
          >
            Put in the group
          </Button>
        </div>
      </form>
    </PopoverPanel>
  );
};

export default PutInGroupDialog;
