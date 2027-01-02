import {
  ChevronRight,
  MoreHorizontal,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Upload,
} from 'lucide-react';
import { useState, type ReactNode } from 'react';
import Button from '@/core/components/atoms/button';
import IconButton from '@/core/components/atoms/icon-button';
import joinClassNames from '@/core/class-names';
import { partsInZone } from '@/core/zoned-time';
import describeGroupCard from '@/features/tasks/entities/describe-group-card';
import { describeGroupAvailability } from '@/features/tasks/entities/group-schedule';
import { groupSections } from '@/features/tasks/entities/group-sections';
import type TaskGroup from '@/features/tasks/entities/task-group';

export type TaskGroupListProps = {
  taskGroups: readonly TaskGroup[];
  selectedTaskGroupId: TaskGroup['id'] | null;
  newGroupDialogId: string;
  importGroupDialogId: string;
  actionsMenuId: string;
  now: Date;
  timeZone: string;
  isNotDueOpen: boolean;
  isCollapsed: boolean;
  isCollapsible: boolean;
  onSetCollapsed: (isCollapsed: boolean) => void;
  onSetNotDueOpen: (isOpen: boolean) => void;
  onSelectTaskGroup: (taskGroupId: TaskGroup['id']) => void;
  onOpenGroupActions: (taskGroupId: TaskGroup['id']) => void;
  onShowGroup: (taskGroupId: TaskGroup['id']) => void;
};

type SectionToggleProps = {
  label: string;
  groupCount: number;
  isOpen: boolean;
  onToggle: () => void;
};

const headerButtonClassName = 'size-7 rounded-md [&_svg]:size-3.5 pointer-coarse:size-11';
const sectionLabelClassName = 'px-2.5 text-xs font-medium text-muted-foreground';

const SectionToggle = ({ label, groupCount, isOpen, onToggle }: SectionToggleProps) => (
  <button
    type="button"
    aria-expanded={isOpen}
    onClick={onToggle}
    className={joinClassNames(
      sectionLabelClassName,
      'flex h-8 w-full items-center gap-1 rounded-[10px] text-left hover:text-foreground focus-visible:ring-4 focus-visible:ring-primary/25 focus-visible:outline-none pointer-coarse:h-11',
    )}
  >
    <ChevronRight
      className={joinClassNames(
        '-ml-1 size-3.5 transition-transform duration-150 motion-reduce:transition-none',
        isOpen && 'rotate-90',
      )}
    />
    <span className="flex-1">{label}</span>
    <span className="tabular-nums">{groupCount}</span>
  </button>
);

const TaskGroupList = ({
  taskGroups,
  selectedTaskGroupId,
  newGroupDialogId,
  importGroupDialogId,
  actionsMenuId,
  now,
  timeZone,
  isNotDueOpen,
  isCollapsed,
  isCollapsible,
  onSetCollapsed,
  onSetNotDueOpen,
  onSelectTaskGroup,
  onOpenGroupActions,
  onShowGroup,
}: TaskGroupListProps) => {
  const [isHiddenOpen, setIsHiddenOpen] = useState(false);
  const { dueGroups, notDueGroups, hiddenGroups } = groupSections(taskGroups);
  const collapseLabel = isCollapsed ? 'Keep the group list open' : 'Collapse the group list';

  const todayDate = partsInZone(now, timeZone).calendarDate;

  const renderGroup = (
    taskGroup: TaskGroup,
    availabilityNote: string | null,
    rowAction: ReactNode,
  ) => {
    const cardNote = taskGroup.card === null ? null : describeGroupCard(taskGroup.card, todayDate);
    const notes = [availabilityNote, cardNote].filter((note) => note !== null);
    const isSelected = taskGroup.id === selectedTaskGroupId;
    return (
      <li
        key={taskGroup.id}
        className={joinClassNames(
          'group/group-row relative flex items-center rounded-[10px] transition-colors duration-150',
          isSelected ? 'bg-background shadow-soft' : 'hover:bg-surface-strong',
        )}
      >
        <button
          type="button"
          aria-current={isSelected ? 'true' : undefined}
          onClick={() => onSelectTaskGroup(taskGroup.id)}
          className={joinClassNames(
            'flex min-h-9 min-w-0 flex-1 items-center gap-2 rounded-[10px] px-2.5 py-1.5 text-left text-sm focus-visible:ring-4 focus-visible:ring-primary/25 focus-visible:outline-none pointer-coarse:min-h-11',
            isSelected
              ? 'font-medium text-foreground'
              : 'text-muted-foreground group-hover/group-row:text-foreground',
          )}
        >
          <span className="grid min-w-0 flex-1">
            <span className="truncate">{taskGroup.name}</span>
            {notes.length === 0 ? null : (
              <span className="truncate text-xs font-normal text-muted-foreground tabular-nums">
                {notes.join(' · ')}
              </span>
            )}
          </span>
          {taskGroup.hidden ? null : (
            <span className="text-xs text-muted-foreground tabular-nums pointer-fine:group-focus-within/group-row:opacity-0 pointer-fine:group-hover/group-row:opacity-0">
              {taskGroup.openTaskCount}
            </span>
          )}
        </button>
        {rowAction}
      </li>
    );
  };

  const renderActionsButton = (taskGroup: TaskGroup) => (
    <IconButton
      label={`Actions for ${taskGroup.name}`}
      popoverTarget={actionsMenuId}
      onClick={() => onOpenGroupActions(taskGroup.id)}
      className="size-7 pointer-coarse:size-11 pointer-fine:absolute pointer-fine:right-1 pointer-fine:opacity-0 pointer-fine:group-focus-within/group-row:opacity-100 pointer-fine:group-hover/group-row:opacity-100"
    >
      <MoreHorizontal />
    </IconButton>
  );

  return (
    <nav
      aria-label="Task groups"
      className="grid min-w-0 grid-cols-[minmax(0,1fr)] content-start gap-3"
    >
      <div className="grid gap-0.5">
        <div className="flex h-8 items-center justify-between pr-1 pointer-coarse:h-11">
          <p className={sectionLabelClassName}>Due now</p>
          <span className="flex items-center">
            <IconButton
              label="Import a group"
              popoverTarget={importGroupDialogId}
              className={headerButtonClassName}
            >
              <Upload />
            </IconButton>
            <IconButton
              label="New group"
              popoverTarget={newGroupDialogId}
              className={headerButtonClassName}
            >
              <Plus />
            </IconButton>
            {isCollapsible ? (
              <IconButton
                label={collapseLabel}
                onClick={() => onSetCollapsed(!isCollapsed)}
                className={headerButtonClassName}
              >
                {isCollapsed ? <PanelLeftOpen /> : <PanelLeftClose />}
              </IconButton>
            ) : null}
          </span>
        </div>
        {dueGroups.length === 0 ? (
          <p className="px-2.5 py-1.5 text-[13px] text-muted-foreground">No group is due now.</p>
        ) : (
          <ul aria-label="Due now" className="grid grid-cols-[minmax(0,1fr)] gap-0.5">
            {dueGroups.map((taskGroup) =>
              renderGroup(taskGroup, null, renderActionsButton(taskGroup)),
            )}
          </ul>
        )}
      </div>
      {notDueGroups.length === 0 ? null : (
        <div className="grid gap-0.5">
          <SectionToggle
            label="Not due now"
            groupCount={notDueGroups.length}
            isOpen={isNotDueOpen}
            onToggle={() => onSetNotDueOpen(!isNotDueOpen)}
          />
          {isNotDueOpen ? (
            <ul aria-label="Not due now" className="grid grid-cols-[minmax(0,1fr)] gap-0.5">
              {notDueGroups.map((taskGroup) =>
                renderGroup(
                  taskGroup,
                  describeGroupAvailability(taskGroup, now, timeZone),
                  renderActionsButton(taskGroup),
                ),
              )}
            </ul>
          ) : null}
        </div>
      )}
      {hiddenGroups.length === 0 ? null : (
        <div className="grid gap-0.5">
          <SectionToggle
            label="Hidden"
            groupCount={hiddenGroups.length}
            isOpen={isHiddenOpen}
            onToggle={() => setIsHiddenOpen(!isHiddenOpen)}
          />
          {isHiddenOpen ? (
            <ul aria-label="Hidden" className="grid grid-cols-[minmax(0,1fr)] gap-0.5">
              {hiddenGroups.map((taskGroup) =>
                renderGroup(
                  taskGroup,
                  null,
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label={`Show ${taskGroup.name} again`}
                    onClick={() => onShowGroup(taskGroup.id)}
                    className="h-7 px-2 text-xs text-primary pointer-coarse:h-11 pointer-coarse:px-3"
                  >
                    Show again
                  </Button>,
                ),
              )}
            </ul>
          ) : null}
        </div>
      )}
    </nav>
  );
};

export default TaskGroupList;
