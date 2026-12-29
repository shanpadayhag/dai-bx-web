export type ListEntryAutomation = 'startClock' | 'completeTasks';

type ListAutomations = {
  onEnter: ListEntryAutomation | null;
  stopsClockOnLeave: boolean;
};

export const NO_LIST_AUTOMATIONS: ListAutomations = { onEnter: null, stopsClockOnLeave: false };

export default ListAutomations;
