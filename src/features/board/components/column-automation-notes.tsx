import { Archive, CircleCheck, CircleStop, Play } from 'lucide-react';
import type { ReactNode } from 'react';
import type BoardList from '@/features/board/entities/board-list';

type AutomationNoteProps = {
  icon: ReactNode;
  children: ReactNode;
};

const AutomationNote = ({ icon, children }: AutomationNoteProps) => (
  <span className="flex items-center gap-1 [&_svg]:size-3 [&_svg]:shrink-0">
    {icon}
    <span>{children}</span>
  </span>
);

type ColumnAutomationNotesProps = {
  boardList: Pick<BoardList, 'onEnter' | 'stopsClockOnLeave' | 'archiveAfter'>;
};

const ColumnAutomationNotes = ({ boardList }: ColumnAutomationNotesProps) => {
  const { onEnter, stopsClockOnLeave, archiveAfter } = boardList;
  if (onEnter === null && !stopsClockOnLeave && archiveAfter === null) return null;
  return (
    <p className="flex flex-wrap gap-x-2 text-[11px] text-muted-foreground/80">
      {onEnter === 'startClock' ? (
        <AutomationNote icon={<Play aria-hidden="true" />}>Starts the clock</AutomationNote>
      ) : null}
      {onEnter === 'completeTasks' ? (
        <AutomationNote icon={<CircleCheck aria-hidden="true" />}>Marks tasks done</AutomationNote>
      ) : null}
      {stopsClockOnLeave ? (
        <AutomationNote icon={<CircleStop aria-hidden="true" />}>Stops on leave</AutomationNote>
      ) : null}
      {archiveAfter === null ? null : (
        <AutomationNote icon={<Archive aria-hidden="true" />}>
          Archives after {archiveAfter}
        </AutomationNote>
      )}
    </p>
  );
};

export default ColumnAutomationNotes;
