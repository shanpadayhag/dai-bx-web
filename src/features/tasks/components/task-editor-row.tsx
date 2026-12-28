import { CornerDownLeft } from 'lucide-react';
import type { FormEvent } from 'react';
import Button from '@/core/components/atoms/button';
import Input from '@/core/components/atoms/input';
import readFormText from '@/core/form-text';

type TaskEditorRowProps = {
  placeholder: string;
  submitLabel: string;
  onSubmitTask: (enteredName: string) => void;
  onCancel: () => void;
};

const TaskEditorRow = ({
  placeholder,
  submitLabel,
  onSubmitTask,
  onCancel,
}: TaskEditorRowProps) => {
  const handleSubmit = (submitEvent: FormEvent<HTMLFormElement>) => {
    submitEvent.preventDefault();
    onSubmitTask(readFormText(new FormData(submitEvent.currentTarget), 'taskName'));
  };

  return (
    <form
      onSubmit={handleSubmit}
      onKeyDown={(keyEvent) => {
        if (keyEvent.key === 'Escape') onCancel();
      }}
      className="relative flex flex-wrap items-center justify-end gap-2 rounded-xl border border-primary/30 bg-background p-1.5 shadow-soft ring-4 ring-primary/10"
    >
      <Input
        name="taskName"
        placeholder={placeholder}
        aria-label={placeholder}
        maxLength={500}
        autoFocus
        isFullWidth={false}
        className="h-8 min-w-[12rem] flex-1 border-0 px-1.5 shadow-none focus-visible:ring-0 pointer-coarse:h-11"
      />
      <Button variant="ghost" size="sm" className="pointer-coarse:h-11" onClick={onCancel}>
        Cancel
      </Button>
      <Button type="submit" size="sm" className="pointer-coarse:h-11">
        {submitLabel}
        <CornerDownLeft />
      </Button>
    </form>
  );
};

export default TaskEditorRow;
