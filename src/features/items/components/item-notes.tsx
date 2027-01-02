import { Check, Pencil } from 'lucide-react';
import { useRef, useState } from 'react';
import Button from '@/core/components/atoms/button';
import LoadingStatus from '@/core/components/molecules/loading-status';
import { CARD_NOTES_MAX_CHARACTERS } from '@/features/board/actions/update-card-notes';
import CardNotes from '@/features/board/components/card-notes';
import { CardNotesSkeleton } from '@/features/board/components/card-panel-skeletons';

type ItemNotesProps = {
  notes: string | null;
  onSaveNotes: (notes: string) => Promise<boolean>;
};

const ItemNotes = ({ notes, onSaveNotes }: ItemNotesProps) => {
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const notesInputRef = useRef<HTMLTextAreaElement>(null);

  const finishEditing = async () => {
    const enteredNotes = notesInputRef.current?.value ?? notes ?? '';
    if (enteredNotes === notes) {
      setIsEditing(false);
      return;
    }
    setIsSaving(true);
    const isSaved = await onSaveNotes(enteredNotes);
    setIsSaving(false);
    if (isSaved) setIsEditing(false);
  };

  return (
    <section className="grid grid-cols-[minmax(0,1fr)] gap-2" aria-labelledby="item-notes-heading">
      <div className="flex items-center justify-between">
        <h3 id="item-notes-heading" className="text-[13px] font-semibold text-foreground">
          Notes
        </h3>
        {isEditing ? (
          <Button
            variant="secondary"
            size="sm"
            className="pointer-coarse:h-11"
            disabled={isSaving}
            aria-busy={isSaving}
            onClick={() => void finishEditing()}
          >
            <Check />
            Done
          </Button>
        ) : (
          <Button
            variant="ghost"
            size="sm"
            className="pointer-coarse:h-11"
            disabled={notes === null}
            onClick={() => setIsEditing(true)}
          >
            <Pencil />
            Edit
          </Button>
        )}
      </div>
      {isEditing ? (
        <>
          <label htmlFor="item-notes" className="sr-only">
            Notes, in Markdown
          </label>
          <textarea
            ref={notesInputRef}
            id="item-notes"
            autoFocus
            defaultValue={notes ?? ''}
            maxLength={CARD_NOTES_MAX_CHARACTERS}
            placeholder="Write in Markdown: **bold**, - lists, [links](https://…)"
            className="field-sizing-content max-h-[50dvh] min-h-32 resize-none rounded-xl border border-border-strong bg-background px-4 py-3 font-mono text-[13px] leading-relaxed text-foreground shadow-soft transition-[border-color,box-shadow] duration-150 focus-visible:border-primary focus-visible:ring-4 focus-visible:ring-primary/15 focus-visible:outline-none"
          />
        </>
      ) : (
        <div className="rounded-xl bg-surface px-4 py-3.5">
          {notes === null ? (
            <LoadingStatus label="Loading notes">
              <CardNotesSkeleton />
            </LoadingStatus>
          ) : (
            <CardNotes notes={notes} />
          )}
        </div>
      )}
    </section>
  );
};

export default ItemNotes;
