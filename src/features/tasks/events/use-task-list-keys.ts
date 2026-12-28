import { useCallback, type KeyboardEvent } from 'react';
import type Task from '@/features/tasks/entities/task';

export const TASK_LIST_SELECTOR = '[data-task-list]';
export const TASK_NAME_SELECTOR = '[data-task-name]';

type TaskListKeysParams = {
  onToggleTaskExpanded: (taskId: Task['id']) => void;
  onStartTask: (taskId: Task['id']) => void;
};

const focusNeighbour = (nameButton: HTMLElement, step: number) => {
  const nameButtons = [
    ...(nameButton.closest(TASK_LIST_SELECTOR)?.querySelectorAll<HTMLElement>(TASK_NAME_SELECTOR) ??
      []),
  ];
  nameButtons[nameButtons.indexOf(nameButton) + step]?.focus();
};

const useTaskListKeys = ({ onToggleTaskExpanded, onStartTask }: TaskListKeysParams) =>
  useCallback(
    (keyEvent: KeyboardEvent<HTMLElement>, task: Task, isStartable: boolean) => {
      const isParent = task.tasks.length > 0;
      const isStartKey = keyEvent.key === 'Enter' && (keyEvent.metaKey || keyEvent.ctrlKey);
      if (isStartKey) {
        keyEvent.preventDefault();
        if (isStartable) onStartTask(task.id);
        return;
      }
      if (keyEvent.metaKey || keyEvent.ctrlKey || keyEvent.altKey || keyEvent.shiftKey) return;
      if (keyEvent.key === 'ArrowDown') focusNeighbour(keyEvent.currentTarget, 1);
      else if (keyEvent.key === 'ArrowUp') focusNeighbour(keyEvent.currentTarget, -1);
      else if (keyEvent.key === 'ArrowRight') {
        if (isParent && !task.isOpen) onToggleTaskExpanded(task.id);
      } else if (keyEvent.key === 'ArrowLeft') {
        if (isParent && task.isOpen) onToggleTaskExpanded(task.id);
      } else return;
      keyEvent.preventDefault();
    },
    [onStartTask, onToggleTaskExpanded],
  );

export default useTaskListKeys;
