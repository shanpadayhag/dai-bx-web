import { useLayoutEffect, useRef, type ReactNode, type RefObject } from 'react';
import joinClassNames from '@/core/class-names';
import useKeyboardInset from '@/core/use-keyboard-inset';

type PickerPanelProps = {
  label: string;
  fieldRef: RefObject<HTMLElement | null>;
  className?: string;
  onDismiss: () => void;
  children: ReactNode;
};

const PickerPanel = ({ label, fieldRef, className, onDismiss, children }: PickerPanelProps) => {
  const panelRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    panelRef.current?.showPopover({ source: fieldRef.current ?? undefined });
  }, [fieldRef]);

  useKeyboardInset(panelRef);

  return (
    <div
      ref={panelRef}
      popover="auto"
      role="dialog"
      aria-label={label}
      onToggle={(toggleEvent) => {
        if (toggleEvent.newState === 'closed') onDismiss();
      }}
      onKeyDown={(keyEvent) => {
        if (keyEvent.key !== 'Escape') return;
        keyEvent.preventDefault();
        keyEvent.stopPropagation();
        onDismiss();
      }}
      className={joinClassNames(
        'picker-panel overflow-y-auto overscroll-contain border border-border bg-background p-0 text-foreground shadow-lift',
        className,
      )}
    >
      {children}
    </div>
  );
};

export default PickerPanel;
