import APP_MENU_ID from '@/core/app-menu-id';
import hidePopover, { showPopover } from '@/core/popover';
import { NEW_TASK_INPUT_ID } from '@/features/tasks/components/new-task-field';

export const QUICK_ADD_PANEL_ID = 'quick-add-panel';

const openQuickAdd = () => {
  hidePopover(APP_MENU_ID);
  const newTaskField = document.getElementById(NEW_TASK_INPUT_ID);
  if (newTaskField === null) showPopover(QUICK_ADD_PANEL_ID);
  else newTaskField.focus();
};

export default openQuickAdd;
