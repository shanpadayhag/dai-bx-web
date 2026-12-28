import { ChevronDown } from 'lucide-react';
import { useState } from 'react';
import PickerPanel from '@/core/components/molecules/picker-panel';
import usePicker from '@/core/use-picker';
import TaskGroupList, {
  type TaskGroupListProps,
} from '@/features/tasks/components/task-group-list';

type TaskGroupSwitcherProps = TaskGroupListProps & {
  title: string;
};

const TaskGroupSwitcher = ({ title, ...groupListProps }: TaskGroupSwitcherProps) => {
  const { taskGroups, selectedTaskGroupId, onSelectTaskGroup } = groupListProps;
  const {
    isPickerOpen,
    fieldRef,
    closePicker,
    hidePicker,
    handleDismiss,
    handleFieldPress,
    handleFieldClick,
  } = usePicker();
  const hiddenGroupIds = taskGroups.filter((taskGroup) => taskGroup.hidden).map(({ id }) => id);
  const listChoice = `${selectedTaskGroupId ?? ''}|${hiddenGroupIds.join()}`;
  const [lastListChoice, setLastListChoice] = useState(listChoice);
  if (lastListChoice !== listChoice) {
    setLastListChoice(listChoice);
    hidePicker();
  }

  return (
    <>
      <button
        ref={fieldRef}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={isPickerOpen}
        onPointerDown={handleFieldPress}
        onClick={handleFieldClick}
        className="-ml-1.5 flex min-h-9 min-w-0 items-center gap-1 rounded-[10px] px-1.5 text-left hover:bg-surface-strong focus-visible:ring-4 focus-visible:ring-primary/25 focus-visible:outline-none pointer-coarse:min-h-11"
      >
        <span className="truncate">{title}</span>
        <ChevronDown aria-hidden="true" className="size-5 shrink-0 text-muted-foreground" />
      </button>
      {isPickerOpen ? (
        <PickerPanel
          label="Choose a group"
          fieldRef={fieldRef}
          className="text-sm font-normal tracking-normal sm:w-[280px]"
          onDismiss={handleDismiss}
        >
          <div className="p-3">
            <TaskGroupList
              {...groupListProps}
              onSelectTaskGroup={(taskGroupId) => {
                closePicker();
                onSelectTaskGroup(taskGroupId);
              }}
            />
          </div>
        </PickerPanel>
      ) : null}
    </>
  );
};

export default TaskGroupSwitcher;
