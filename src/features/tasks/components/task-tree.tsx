import joinClassNames from '@/core/class-names';
import TaskEditorRow from '@/features/tasks/components/task-editor-row';
import TaskRow, { type TaskRowCallbacks } from '@/features/tasks/components/task-row';
import type Task from '@/features/tasks/entities/task';

type TaskTreeProps = TaskRowCallbacks & {
  tasks: Task[];
  addingSubtaskToId: Task['id'] | null;
  onAddSubtask: (enteredName: string, parentTaskId: string) => void;
  onCancelTaskEditor: () => void;
  depth?: number;
};

const DEEPEST_INDENTED_LEVEL = 4;

const subtaskListClassName = (depth: number) =>
  joinClassNames(
    'grid grid-cols-[minmax(0,1fr)] gap-0.5',
    depth <= DEEPEST_INDENTED_LEVEL &&
      'relative pl-5 before:absolute before:inset-y-0 before:left-[21px] before:w-px before:bg-border sm:before:left-[25px]',
  );

const TaskTree = ({
  tasks,
  addingSubtaskToId,
  onAddSubtask,
  onCancelTaskEditor,
  depth = 0,
  ...taskRowCallbacks
}: TaskTreeProps) => (
  <ul
    aria-label={depth === 0 ? 'Tasks' : undefined}
    data-task-list={depth === 0 ? '' : undefined}
    className={depth === 0 ? 'grid grid-cols-[minmax(0,1fr)] gap-0.5' : subtaskListClassName(depth)}
  >
    {tasks.map((task) => (
      <li key={task.id}>
        <TaskRow task={task} {...taskRowCallbacks} />
        {task.isOpen && (task.tasks.length > 0 || task.id === addingSubtaskToId) ? (
          <div className="mt-0.5 grid grid-cols-[minmax(0,1fr)] gap-0.5">
            {task.tasks.length > 0 ? (
              <TaskTree
                tasks={task.tasks}
                addingSubtaskToId={addingSubtaskToId}
                onAddSubtask={onAddSubtask}
                onCancelTaskEditor={onCancelTaskEditor}
                depth={depth + 1}
                {...taskRowCallbacks}
              />
            ) : null}
            {task.id === addingSubtaskToId ? (
              <div className={subtaskListClassName(depth + 1)}>
                <TaskEditorRow
                  placeholder="New subtask"
                  submitLabel="Add"
                  onSubmitTask={(enteredName) => onAddSubtask(enteredName, task.id)}
                  onCancel={onCancelTaskEditor}
                />
              </div>
            ) : null}
          </div>
        ) : null}
      </li>
    ))}
  </ul>
);

export default TaskTree;
