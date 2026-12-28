import { useEffect } from 'react';

const TASKS_CHANGED_EVENT_NAME = 'daibx:tasks-changed';

const announceTasksChanged = () => window.dispatchEvent(new Event(TASKS_CHANGED_EVENT_NAME));

const useTasksChanged = (onTasksChanged: () => void) => {
  useEffect(() => {
    window.addEventListener(TASKS_CHANGED_EVENT_NAME, onTasksChanged);
    return () => window.removeEventListener(TASKS_CHANGED_EVENT_NAME, onTasksChanged);
  }, [onTasksChanged]);
};

export { announceTasksChanged };
export default useTasksChanged;
