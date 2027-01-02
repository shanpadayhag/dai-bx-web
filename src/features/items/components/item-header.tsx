import { MoreHorizontal, Play, X } from 'lucide-react';
import joinClassNames from '@/core/class-names';
import Button from '@/core/components/atoms/button';
import CompletionCircle from '@/core/components/atoms/completion-circle';
import IconButton from '@/core/components/atoms/icon-button';
import useDraftText from '@/features/tasks/events/use-draft-text';
import { RUNNING_LIST_ID } from '@/features/tracking/events/use-tracking-events';

type ItemHeaderProps = {
  name: string;
  isDone: boolean;
  isRunning: boolean;
  canStart: boolean;
  menuId: string;
  onSaveName: (enteredName: string) => void;
  onToggleDone: ((isDone: boolean) => void) | null;
  onStart: () => void;
  onClose: () => void;
};

const headerButtonClassName = 'mt-0.5 pointer-coarse:mt-0 pointer-coarse:size-11';

const ItemHeader = ({
  name,
  isDone,
  isRunning,
  canStart,
  menuId,
  onSaveName,
  onToggleDone,
  onStart,
  onClose,
}: ItemHeaderProps) => {
  const nameField = useDraftText<HTMLTextAreaElement>(name, (enteredName) => {
    const nextName = enteredName.trim();
    if (nextName !== '' && nextName !== name) onSaveName(nextName);
  });

  return (
    <>
      <div className="sticky top-0 z-20 flex items-start gap-1 bg-background px-4 pt-4 pb-2 @md:px-6 @md:pt-5">
        {onToggleDone === null ? null : (
          <CompletionCircle
            isDone={isDone}
            label={`Mark ${name} as done`}
            className="mt-0.5 -ml-1.5 pointer-coarse:mt-0 pointer-coarse:-ml-3"
            onToggle={() => onToggleDone(!isDone)}
          />
        )}
        <textarea
          {...nameField}
          rows={1}
          maxLength={500}
          aria-label="Name"
          className={joinClassNames(
            'field-sizing-content max-h-40 min-h-9 min-w-0 flex-1 resize-none rounded-lg border border-transparent bg-transparent px-2 py-1 text-lg leading-7 font-semibold tracking-[-0.01em] text-foreground hover:border-border focus-visible:border-primary focus-visible:ring-4 focus-visible:ring-primary/15 focus-visible:outline-none pointer-coarse:min-h-11 pointer-coarse:py-2',
            onToggleDone === null && '-ml-2',
            isDone && 'text-muted-foreground line-through decoration-border-strong',
          )}
        />
        <IconButton label="More actions" popoverTarget={menuId} className={headerButtonClassName}>
          <MoreHorizontal />
        </IconButton>
        <IconButton label="Close details" onClick={onClose} className={headerButtonClassName}>
          <X />
        </IconButton>
      </div>
      {isRunning ? (
        <div className="px-4 pb-3 @md:px-6">
          <Button
            variant="secondary"
            size="sm"
            popoverTarget={RUNNING_LIST_ID}
            aria-label={`${name} is running: show what’s running`}
            className="text-primary pointer-coarse:h-11"
          >
            <span className="size-1.5 animate-pulse-dot rounded-full bg-primary" />
            Running
          </Button>
        </div>
      ) : canStart ? (
        <div className="px-4 pb-3 @md:px-6">
          <Button
            size="sm"
            aria-label={`Start ${name}`}
            className="pointer-coarse:h-11"
            onClick={onStart}
          >
            <Play className="fill-current" />
            Start
          </Button>
        </div>
      ) : null}
    </>
  );
};

export default ItemHeader;
