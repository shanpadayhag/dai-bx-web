import { useCallback, useEffect, useRef } from 'react';
import { toast } from 'sonner';
import DeleteUndone from '@/features/tasks/entities/delete-undone';

export const DELETE_UNDO_MILLIS = 6_000;

type PendingDelete = {
  send: (outlivesPage: boolean) => void;
  undo: () => void;
};

const describeDelete = (taskName: string, subtaskCount: number, hasCard: boolean) => {
  const deletedParts = [
    ...(subtaskCount === 0
      ? []
      : [subtaskCount === 1 ? 'its subtask' : `its ${subtaskCount} subtasks`]),
    ...(hasCard ? ['its card'] : []),
  ];
  return deletedParts.length === 0
    ? `Deleted “${taskName}”`
    : `Deleted “${taskName}” and ${deletedParts.join(' and ')}`;
};

const usePendingDeletes = () => {
  const pendingDeletesRef = useRef(new Map<string, PendingDelete>());

  const waitForUndo = useCallback(
    (taskId: string, taskName: string, subtaskCount: number, hasCard: boolean) =>
      new Promise<boolean>((resolve, reject) => {
        const toastId = `delete-${taskId}`;
        const settle = () => {
          window.clearTimeout(sendTimerId);
          pendingDeletesRef.current.delete(taskId);
          toast.dismiss(toastId);
        };
        const pendingDelete: PendingDelete = {
          send: (outlivesPage) => {
            settle();
            resolve(outlivesPage);
          },
          undo: () => {
            settle();
            reject(new DeleteUndone());
          },
        };
        const sendTimerId = window.setTimeout(() => pendingDelete.send(false), DELETE_UNDO_MILLIS);
        pendingDeletesRef.current.set(taskId, pendingDelete);
        toast(describeDelete(taskName, subtaskCount, hasCard), {
          id: toastId,
          duration: Infinity,
          action: { label: 'Undo', onClick: pendingDelete.undo },
        });
      }),
    [],
  );

  const sendPendingDeletes = useCallback((outlivesPage: boolean) => {
    for (const pendingDelete of [...pendingDeletesRef.current.values()]) {
      pendingDelete.send(outlivesPage);
    }
  }, []);

  const dropPendingDeletes = useCallback(() => {
    for (const pendingDelete of [...pendingDeletesRef.current.values()]) pendingDelete.undo();
  }, []);

  useEffect(() => {
    const sendBeforePageCloses = () => sendPendingDeletes(true);
    window.addEventListener('pagehide', sendBeforePageCloses);
    return () => {
      window.removeEventListener('pagehide', sendBeforePageCloses);
      sendPendingDeletes(false);
    };
  }, [sendPendingDeletes]);

  return { waitForUndo, sendPendingDeletes, dropPendingDeletes };
};

export default usePendingDeletes;
