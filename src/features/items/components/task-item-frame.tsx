import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react';
import useKeyboardInset from '@/core/use-keyboard-inset';
import { COMPUTER_WIDTH_QUERY } from '@/core/use-media-query';
import { taskNameId } from '@/features/tasks/components/task-row';
import { TASK_LIST_SELECTOR, TASK_NAME_SELECTOR } from '@/features/tasks/events/use-task-list-keys';

type TaskItemFrameProps = {
  taskId: string;
  taskName: string;
  onClose: () => void;
  children: ReactNode;
};

const isInside = (pressTarget: Element, selector: string) => pressTarget.closest(selector) !== null;

const keepsPanelOpen = (pressTarget: Element) =>
  isInside(pressTarget, '[popover], [data-sonner-toaster]') ||
  isInside(pressTarget, TASK_NAME_SELECTOR) ||
  (isInside(pressTarget, TASK_LIST_SELECTOR) && window.matchMedia(COMPUTER_WIDTH_QUERY).matches);

const isAutoPopoverOpen = () =>
  [...document.querySelectorAll('[popover="auto"]')].some((popoverElement) =>
    popoverElement.matches(':popover-open'),
  );

const TaskItemFrame = ({ taskId, taskName, onClose, children }: TaskItemFrameProps) => {
  const panelRef = useRef<HTMLDivElement>(null);

  useKeyboardInset(panelRef);

  useLayoutEffect(() => {
    const panelElement = panelRef.current;
    panelElement?.showPopover();
    return () => {
      const focusedElement = document.activeElement;
      const isFocusElsewhere =
        focusedElement !== null &&
        focusedElement !== document.body &&
        !panelElement?.contains(focusedElement);
      const lastTaskId = panelElement?.dataset.taskId;
      panelElement?.hidePopover();
      if (isFocusElsewhere || lastTaskId === undefined) return;
      document.getElementById(taskNameId(lastTaskId))?.focus({ preventScroll: true });
    };
  }, []);

  useEffect(() => {
    panelRef.current?.focus({ preventScroll: true });
  }, [taskId]);

  useEffect(() => {
    const closeOnOutsidePress = (pressEvent: PointerEvent) => {
      if (pressEvent.target instanceof Element && !keepsPanelOpen(pressEvent.target)) onClose();
    };
    const closeOnEscape = (keyEvent: KeyboardEvent) => {
      if (keyEvent.key !== 'Escape' || keyEvent.defaultPrevented) return;
      if (!isAutoPopoverOpen()) onClose();
    };
    document.addEventListener('pointerdown', closeOnOutsidePress);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsidePress);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [onClose]);

  return (
    <div
      ref={panelRef}
      popover="manual"
      role="dialog"
      tabIndex={-1}
      data-task-id={taskId}
      aria-label={`Details of ${taskName}`}
      className="details-panel overflow-y-auto overscroll-contain bg-background text-foreground shadow-lift focus:outline-none"
    >
      {children}
    </div>
  );
};

export default TaskItemFrame;
