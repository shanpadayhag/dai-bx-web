import { useState, type ReactNode } from 'react';
import Input from '@/core/components/atoms/input';
import Select from '@/core/components/atoms/select';
import Switch from '@/core/components/atoms/switch';
import type BoardList from '@/features/board/entities/board-list';
import type ListAutomations from '@/features/board/entities/list-automations';
import type { ListEntryAutomation } from '@/features/board/entities/list-automations';

type ArchiveAfterSaving = { hint: string | null };

type ColumnSettingHandlers = {
  onChangeAutomations: (listId: string, listAutomations: Partial<ListAutomations>) => void;
  onSaveArchiveAfter: (listId: string, enteredText: string) => Promise<ArchiveAfterSaving>;
};

type BoardColumnsSettingsProps = ColumnSettingHandlers & {
  headingId: string;
  lists: readonly BoardList[];
};

const NO_ENTRY_AUTOMATION = '';

const entryAutomationLabels: Record<ListEntryAutomation, string> = {
  startClock: 'Start the clock',
  completeTasks: 'Mark its tasks done',
};

const isEntryAutomation = (optionValue: string): optionValue is ListEntryAutomation =>
  optionValue in entryAutomationLabels;

const columnEntryFieldId = (listId: string) => `column-on-enter-${listId}`;

type ColumnSettingRowProps = {
  label: ReactNode;
  children: ReactNode;
};

const ColumnSettingRow = ({ label, children }: ColumnSettingRowProps) => (
  <div className="grid gap-1.5 sm:grid-cols-[minmax(0,1fr)_13rem] sm:items-center sm:gap-3">
    {label}
    {children}
  </div>
);

type ArchiveAfterRowProps = Pick<ColumnSettingHandlers, 'onSaveArchiveAfter'> & {
  listId: string;
  archiveAfter: string;
};

const ArchiveAfterRow = ({ listId, archiveAfter, onSaveArchiveAfter }: ArchiveAfterRowProps) => {
  const [refusedHint, setRefusedHint] = useState<string | null>(null);
  const [resetCount, setResetCount] = useState(0);
  const inputId = `archive-after-${listId}`;
  const hintId = `${inputId}-hint`;

  const saveEnteredText = async (enteredText: string) => {
    if (enteredText.trim() === archiveAfter) return;
    const archiveAfterSaving = await onSaveArchiveAfter(listId, enteredText);
    setRefusedHint(archiveAfterSaving.hint);
    setResetCount((currentResetCount) => currentResetCount + 1);
  };

  return (
    <ColumnSettingRow
      label={
        <label htmlFor={inputId} className="text-[13px] text-muted-foreground">
          Archive after
        </label>
      }
    >
      <Input
        key={`${archiveAfter}-${resetCount}`}
        id={inputId}
        defaultValue={archiveAfter}
        placeholder="Never"
        maxLength={20}
        autoComplete="off"
        spellCheck={false}
        aria-invalid={refusedHint !== null}
        aria-describedby={refusedHint === null ? undefined : hintId}
        onKeyDown={(keyEvent) => {
          if (keyEvent.key !== 'Enter') return;
          keyEvent.preventDefault();
          keyEvent.currentTarget.blur();
        }}
        onBlur={(blurEvent) => void saveEnteredText(blurEvent.currentTarget.value)}
        className="tabular-nums aria-invalid:border-danger pointer-coarse:h-11"
      />
      {refusedHint === null ? null : (
        <p id={hintId} role="alert" className="text-xs font-medium text-danger sm:col-start-2">
          {refusedHint}
        </p>
      )}
    </ColumnSettingRow>
  );
};

type ColumnSettingsBlockProps = ColumnSettingHandlers & {
  boardList: BoardList;
};

const ColumnSettingsBlock = ({
  boardList,
  onChangeAutomations,
  onSaveArchiveAfter,
}: ColumnSettingsBlockProps) => {
  const nameId = `column-settings-${boardList.id}`;
  const entryFieldId = columnEntryFieldId(boardList.id);
  return (
    <li
      role="group"
      aria-labelledby={nameId}
      className="grid gap-3 px-3 py-3.5 transition-colors duration-150 first:rounded-t-xl last:rounded-b-xl focus-within:bg-surface sm:gap-2"
    >
      <h4 id={nameId} className="truncate text-sm font-medium text-foreground">
        {boardList.name}
      </h4>
      <ColumnSettingRow
        label={
          <label htmlFor={entryFieldId} className="text-[13px] text-muted-foreground">
            When a card enters
          </label>
        }
      >
        <Select
          id={entryFieldId}
          value={boardList.onEnter ?? NO_ENTRY_AUTOMATION}
          onChange={(changeEvent) => {
            const chosenValue = changeEvent.currentTarget.value;
            onChangeAutomations(boardList.id, {
              onEnter: isEntryAutomation(chosenValue) ? chosenValue : null,
            });
          }}
          className="pointer-coarse:h-11"
        >
          <option value={NO_ENTRY_AUTOMATION}>Do nothing</option>
          {Object.entries(entryAutomationLabels).map(([entryAutomation, automationLabel]) => (
            <option key={entryAutomation} value={entryAutomation}>
              {automationLabel}
            </option>
          ))}
        </Select>
      </ColumnSettingRow>
      <ColumnSettingRow
        label={<span className="text-[13px] text-muted-foreground">When a card leaves</span>}
      >
        <label className="flex min-h-10 cursor-pointer items-center justify-between gap-3 text-sm text-foreground pointer-coarse:min-h-11">
          Stop the clock
          <Switch
            isOn={boardList.stopsClockOnLeave}
            label="Stop the clock when a card leaves"
            onToggle={() =>
              onChangeAutomations(boardList.id, {
                stopsClockOnLeave: !boardList.stopsClockOnLeave,
              })
            }
          />
        </label>
      </ColumnSettingRow>
      <ArchiveAfterRow
        listId={boardList.id}
        archiveAfter={boardList.archiveAfter ?? ''}
        onSaveArchiveAfter={onSaveArchiveAfter}
      />
    </li>
  );
};

const BoardColumnsSettings = ({
  headingId,
  lists,
  onChangeAutomations,
  onSaveArchiveAfter,
}: BoardColumnsSettingsProps) => (
  <section className="grid gap-3" aria-labelledby={headingId}>
    <div className="grid gap-0.5">
      <h3 id={headingId} className="text-[13px] font-medium text-foreground">
        Columns
      </h3>
      <p className="text-xs text-muted-foreground">
        What happens when you move a card in or out. Archive after takes a length like 3d, 2w or 1m.
        Leave it empty to keep cards.
      </p>
    </div>
    {lists.length === 0 ? (
      <p className="rounded-xl border border-dashed border-border-strong px-4 py-5 text-center text-[13px] text-muted-foreground">
        No columns yet.
      </p>
    ) : (
      <ul className="grid divide-y divide-border rounded-xl border border-border">
        {lists.map((boardList) => (
          <ColumnSettingsBlock
            key={boardList.id}
            boardList={boardList}
            onChangeAutomations={onChangeAutomations}
            onSaveArchiveAfter={onSaveArchiveAfter}
          />
        ))}
      </ul>
    )}
  </section>
);

export type { ArchiveAfterSaving };
export { columnEntryFieldId };
export default BoardColumnsSettings;
