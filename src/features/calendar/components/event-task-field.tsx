import { useEffect, useState } from 'react';
import type AppError from '@/core/app-error';
import Select from '@/core/components/atoms/select';
import Skeleton from '@/core/components/atoms/skeleton';
import Field from '@/core/components/molecules/field';
import LoadFailed from '@/core/components/molecules/load-failed';
import LoadingStatus from '@/core/components/molecules/loading-status';
import type { LinkedTask } from '@/features/calendar/entities/calendar-event';
import { linkableTaskChoices, type TaskChoice } from '@/features/calendar/entities/task-choice';

type TaskGroupChoice = {
  id: string;
  name: string;
};

type EventTaskFieldProps = {
  idPrefix: string;
  linkedTask: LinkedTask | null;
  taskGroups: readonly TaskGroupChoice[] | null;
  groupsLoadError: AppError | null;
  onReloadGroups: () => void;
  taskErrorsByGroupId: Readonly<Record<string, AppError>>;
  taskChoicesByGroupId: Readonly<Record<string, readonly TaskChoice[]>>;
  onLoadGroupTasks: (groupId: string) => void;
};

type WaitingFieldProps = {
  label: string;
  loadingLabel: string;
};

const WaitingField = ({ label, loadingLabel }: WaitingFieldProps) => (
  <div className="grid content-start gap-1.5">
    <span className="text-[13px] font-medium text-foreground">{label}</span>
    <LoadingStatus label={loadingLabel}>
      <Skeleton className="h-10 rounded-[10px]" />
    </LoadingStatus>
  </div>
);

const EventTaskField = ({
  idPrefix,
  linkedTask,
  taskGroups,
  groupsLoadError,
  onReloadGroups,
  taskErrorsByGroupId,
  taskChoicesByGroupId,
  onLoadGroupTasks,
}: EventTaskFieldProps) => {
  const [chosenGroupId, setChosenGroupId] = useState(linkedTask?.groupId ?? '');
  const tasksLoadError = taskErrorsByGroupId[chosenGroupId] ?? null;
  const groupTaskChoices =
    chosenGroupId === '' ? null : (taskChoicesByGroupId[chosenGroupId] ?? null);
  const taskChoices =
    groupTaskChoices === null
      ? null
      : linkableTaskChoices(groupTaskChoices, linkedTask?.id ?? null);

  useEffect(() => {
    if (chosenGroupId !== '' && groupTaskChoices === null && tasksLoadError === null) {
      onLoadGroupTasks(chosenGroupId);
    }
  }, [chosenGroupId, groupTaskChoices, onLoadGroupTasks, tasksLoadError]);

  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-1">
      {taskGroups === null && groupsLoadError !== null ? (
        <LoadFailed loadError={groupsLoadError} onRetry={onReloadGroups} />
      ) : taskGroups === null ? (
        <WaitingField label="Task group" loadingLabel="Loading task groups" />
      ) : (
        <Field label="Task group" htmlFor={`${idPrefix}-group`}>
          <Select
            id={`${idPrefix}-group`}
            value={chosenGroupId}
            onChange={(changeEvent) => setChosenGroupId(changeEvent.currentTarget.value)}
          >
            <option value="">No task</option>
            {taskGroups.map((taskGroup) => (
              <option key={taskGroup.id} value={taskGroup.id}>
                {taskGroup.name}
              </option>
            ))}
            {linkedTask !== null &&
            !taskGroups.some((taskGroup) => taskGroup.id === linkedTask.groupId) ? (
              <option value={linkedTask.groupId}>{linkedTask.groupName}</option>
            ) : null}
          </Select>
        </Field>
      )}
      {chosenGroupId === '' ? (
        <input type="hidden" name="taskId" value="" />
      ) : taskChoices === null && tasksLoadError !== null ? (
        <LoadFailed loadError={tasksLoadError} onRetry={() => onLoadGroupTasks(chosenGroupId)} />
      ) : taskChoices === null ? (
        <WaitingField label="Task" loadingLabel="Loading tasks" />
      ) : (
        <Field label="Task" htmlFor={`${idPrefix}-task`}>
          <Select
            key={chosenGroupId}
            id={`${idPrefix}-task`}
            name="taskId"
            defaultValue={
              linkedTask !== null && linkedTask.groupId === chosenGroupId
                ? linkedTask.id
                : undefined
            }
          >
            {taskChoices.length === 0 ? (
              <option value="">No open tasks here</option>
            ) : (
              taskChoices.map((taskChoice) => (
                <option key={taskChoice.id} value={taskChoice.id}>
                  {taskChoice.name}
                </option>
              ))
            )}
          </Select>
        </Field>
      )}
    </div>
  );
};

export type { TaskGroupChoice };
export default EventTaskField;
