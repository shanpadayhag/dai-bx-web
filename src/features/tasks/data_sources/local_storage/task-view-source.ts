export type TaskView = 'open' | 'all';

const LAST_TASK_GROUP_ID_KEY = 'daibx:last-task-group-id';
const TASK_VIEW_KEY = 'daibx:task-view';
const GROUP_LIST_COLLAPSED_KEY = 'daibx:group-list-collapsed';
const NOT_DUE_OPEN_KEY = 'daibx:not-due-open';
const STORED_TRUE = 'true';
const STORED_FALSE = 'false';

const readStoredText = (storageKey: string) => {
  try {
    return window.localStorage.getItem(storageKey);
  } catch {
    return null;
  }
};

const writeStoredText = (storageKey: string, storedText: string) => {
  try {
    window.localStorage.setItem(storageKey, storedText);
  } catch {
    return;
  }
};

const localStorageTaskViewSource = {
  findLastTaskGroupId: () => readStoredText(LAST_TASK_GROUP_ID_KEY),
  saveLastTaskGroupId: (taskGroupId: string) =>
    writeStoredText(LAST_TASK_GROUP_ID_KEY, taskGroupId),
  findTaskView: (): TaskView => (readStoredText(TASK_VIEW_KEY) === 'open' ? 'open' : 'all'),
  saveTaskView: (taskView: TaskView) => writeStoredText(TASK_VIEW_KEY, taskView),
  findIsGroupListCollapsed: () => readStoredText(GROUP_LIST_COLLAPSED_KEY) === STORED_TRUE,
  saveIsGroupListCollapsed: (isCollapsed: boolean) =>
    writeStoredText(GROUP_LIST_COLLAPSED_KEY, isCollapsed ? STORED_TRUE : STORED_FALSE),
  findIsNotDueOpen: () => readStoredText(NOT_DUE_OPEN_KEY) === STORED_TRUE,
  saveIsNotDueOpen: (isOpen: boolean) =>
    writeStoredText(NOT_DUE_OPEN_KEY, isOpen ? STORED_TRUE : STORED_FALSE),
};

export default localStorageTaskViewSource;
