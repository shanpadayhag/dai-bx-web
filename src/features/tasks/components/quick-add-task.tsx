'use client';

import { useRef, type FormEvent } from 'react';
import Button from '@/core/components/atoms/button';
import Input from '@/core/components/atoms/input';
import Select from '@/core/components/atoms/select';
import Skeleton from '@/core/components/atoms/skeleton';
import Field from '@/core/components/molecules/field';
import LoadFailed from '@/core/components/molecules/load-failed';
import LoadingStatus from '@/core/components/molecules/loading-status';
import PopoverPanel from '@/core/components/molecules/popover-panel';
import readFormText from '@/core/form-text';
import useShortcut from '@/core/use-shortcut';
import openQuickAdd, { QUICK_ADD_PANEL_ID } from '@/features/tasks/events/open-quick-add';
import useQuickAdd from '@/features/tasks/events/use-quick-add';

const QUICK_ADD_SHORTCUT_KEY = 'n';

const QuickAddTask = () => {
  const quickAdd = useQuickAdd();
  const { taskGroups, groupsLoadError } = quickAdd;
  const nameInputRef = useRef<HTMLInputElement>(null);
  useShortcut(QUICK_ADD_SHORTCUT_KEY, openQuickAdd);

  const handleSubmit = async (submitEvent: FormEvent<HTMLFormElement>) => {
    submitEvent.preventDefault();
    const quickAddForm = submitEvent.currentTarget;
    const enteredName = readFormText(new FormData(quickAddForm), 'taskName');
    if (await quickAdd.handleAddTask(enteredName)) quickAddForm.reset();
    nameInputRef.current?.focus();
  };

  return (
    <PopoverPanel
      id={QUICK_ADD_PANEL_ID}
      label="New task"
      onToggle={(toggleEvent) => {
        if (toggleEvent.newState !== 'open') return;
        nameInputRef.current?.focus();
        quickAdd.handleOpen();
      }}
    >
      <form
        className="grid grid-cols-[minmax(0,1fr)] gap-4 p-5"
        onSubmit={(submitEvent) => void handleSubmit(submitEvent)}
      >
        <h2 className="text-base font-semibold text-foreground">New task</h2>
        <Field label="Name" htmlFor="quick-add-name">
          <Input
            ref={nameInputRef}
            id="quick-add-name"
            name="taskName"
            maxLength={500}
            autoComplete="off"
            required
            className="pointer-coarse:h-11"
          />
        </Field>
        {taskGroups === null && groupsLoadError !== null ? (
          <LoadFailed
            loadError={groupsLoadError}
            onRetry={() => void quickAdd.handleLoadGroups()}
          />
        ) : taskGroups === null ? (
          <LoadingStatus label="Loading your groups" className="grid gap-1.5">
            <p className="text-[13px] font-medium text-foreground">Group</p>
            <Skeleton className="h-10 w-full rounded-[10px] pointer-coarse:h-11" />
          </LoadingStatus>
        ) : taskGroups.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            There’s no group to add it to yet. Make one on the Tasks page first.
          </p>
        ) : (
          <Field label="Group" htmlFor="quick-add-group">
            <Select
              id="quick-add-group"
              value={quickAdd.chosenGroupId ?? ''}
              onChange={(changeEvent) => quickAdd.setChosenGroupId(changeEvent.target.value)}
              className="pointer-coarse:h-11"
            >
              {taskGroups.map((taskGroup) => (
                <option key={taskGroup.id} value={taskGroup.id}>
                  {taskGroup.name}
                </option>
              ))}
            </Select>
          </Field>
        )}
        {quickAdd.addError === null ? null : (
          <div
            role="alert"
            className="grid gap-0.5 rounded-xl bg-danger-soft px-3 py-2.5 text-[13px]"
          >
            <p className="font-medium text-danger">{quickAdd.addError.title}</p>
            <p className="text-foreground">{quickAdd.addError.description}</p>
          </div>
        )}
        <div className="flex items-center justify-between gap-3">
          <p aria-live="polite" className="min-w-0 truncate text-[13px] text-muted-foreground">
            {quickAdd.addedText}
          </p>
          <span className="flex shrink-0 gap-2">
            <Button
              variant="ghost"
              className="pointer-coarse:h-11"
              popoverTarget={QUICK_ADD_PANEL_ID}
              popoverTargetAction="hide"
            >
              Close
            </Button>
            <Button
              type="submit"
              className="pointer-coarse:h-11"
              disabled={quickAdd.isAdding || quickAdd.chosenGroupId === null}
              aria-busy={quickAdd.isAdding}
            >
              Add task
            </Button>
          </span>
        </div>
      </form>
    </PopoverPanel>
  );
};

export default QuickAddTask;
