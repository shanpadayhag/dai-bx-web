import type { RenameEventsRequest } from '@/core/rename-events';

type PendingTaskRename = {
  taskId: string;
  renameRequest: RenameEventsRequest;
};

export default PendingTaskRename;
