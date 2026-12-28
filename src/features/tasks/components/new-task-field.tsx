import { Plus } from 'lucide-react';
import Input from '@/core/components/atoms/input';
import readFormText from '@/core/form-text';

export const NEW_TASK_INPUT_ID = 'new-task-name';

type NewTaskFieldProps = {
  groupName: string;
  onAddTask: (enteredName: string) => boolean;
};

const NewTaskField = ({ groupName, onAddTask }: NewTaskFieldProps) => (
  <form
    className="flex items-center gap-2 border-b border-border px-3 pb-1.5"
    onSubmit={(submitEvent) => {
      submitEvent.preventDefault();
      const newTaskForm = submitEvent.currentTarget;
      if (onAddTask(readFormText(new FormData(newTaskForm), 'taskName'))) newTaskForm.reset();
    }}
  >
    <Plus className="size-4 text-primary" />
    <Input
      id={NEW_TASK_INPUT_ID}
      name="taskName"
      maxLength={500}
      autoComplete="off"
      placeholder={`Add a task to ${groupName}`}
      aria-label={`Add a task to ${groupName}`}
      className="h-9 border-0 px-0 shadow-none focus-visible:ring-0 pointer-coarse:h-11"
    />
  </form>
);

export default NewTaskField;
