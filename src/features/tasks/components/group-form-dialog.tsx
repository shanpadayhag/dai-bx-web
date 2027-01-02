import { FolderPlus, Settings2, Trash2 } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import Button from '@/core/components/atoms/button';
import Input from '@/core/components/atoms/input';
import Field from '@/core/components/molecules/field';
import PopoverPanel from '@/core/components/molecules/popover-panel';
import GroupScheduleFields from '@/features/tasks/components/group-schedule-fields';
import type { GroupShows, GroupUnchecks } from '@/features/tasks/entities/group-schedule';

type GroupFormDialogProps = {
  dialogId: string;
  title: string;
  description: string;
  submitLabel: string;
  initialName: string;
  initialShows: GroupShows | null;
  initialUnchecks: GroupUnchecks | null;
  firstDate: string;
  isSubmitting: boolean;
  deleteDialogId?: string;
  onSubmit: (submitEvent: FormEvent<HTMLFormElement>) => void;
};

const GroupFormDialog = ({
  dialogId,
  title,
  description,
  submitLabel,
  initialName,
  initialShows,
  initialUnchecks,
  firstDate,
  isSubmitting,
  deleteDialogId,
  onSubmit,
}: GroupFormDialogProps) => {
  const nameInputId = `${dialogId}-name`;
  const [resetCount, setResetCount] = useState(0);

  useEffect(() => {
    const dialogElement = document.getElementById(dialogId);
    if (dialogElement === null) return;
    const focusNameOnOpen = (toggleEvent: Event) => {
      if ((toggleEvent as ToggleEvent).newState === 'open') {
        document.getElementById(nameInputId)?.focus();
      }
    };
    dialogElement.addEventListener('toggle', focusNameOnOpen);
    return () => dialogElement.removeEventListener('toggle', focusNameOnOpen);
  }, [dialogId, nameInputId]);

  return (
    <PopoverPanel id={dialogId} label={title}>
      <form
        className="grid max-h-[calc(100dvh-2rem)] gap-5 overflow-y-auto p-5 sm:p-6"
        onSubmit={onSubmit}
        onReset={() => setResetCount((currentCount) => currentCount + 1)}
      >
        <div className="flex items-start gap-3">
          <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary-soft-foreground">
            {deleteDialogId === undefined ? (
              <FolderPlus className="size-5" />
            ) : (
              <Settings2 className="size-5" />
            )}
          </span>
          <div className="grid gap-1">
            <h2 className="text-base font-semibold text-foreground">{title}</h2>
            <p className="text-sm text-muted-foreground">{description}</p>
          </div>
        </div>
        <Field label="Name" htmlFor={nameInputId}>
          <Input
            id={nameInputId}
            name="groupName"
            defaultValue={initialName}
            maxLength={500}
            placeholder="Like a project or a day"
          />
        </Field>
        <GroupScheduleFields
          key={resetCount}
          idPrefix={`${dialogId}-schedule`}
          firstDate={firstDate}
          initialShows={initialShows}
          initialUnchecks={initialUnchecks}
        />
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
          {deleteDialogId === undefined ? (
            <span />
          ) : (
            <Button
              variant="ghost"
              popoverTarget={deleteDialogId}
              className="-ml-2 text-danger hover:bg-danger-soft hover:text-danger"
            >
              <Trash2 />
              Delete group
            </Button>
          )}
          <div className="flex gap-2">
            <Button variant="ghost" popoverTarget={dialogId} popoverTargetAction="hide">
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting} aria-busy={isSubmitting}>
              {submitLabel}
            </Button>
          </div>
        </div>
      </form>
    </PopoverPanel>
  );
};

export default GroupFormDialog;
