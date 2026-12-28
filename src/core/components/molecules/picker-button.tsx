import { X } from 'lucide-react';
import type { ReactNode, Ref } from 'react';
import joinClassNames from '@/core/class-names';

type PickerButtonProps = {
  id: string;
  label: string;
  valueText: string;
  isEmpty: boolean;
  isOpen: boolean;
  isDisabled: boolean;
  isInvalid?: boolean;
  icon: ReactNode;
  ref: Ref<HTMLButtonElement>;
  onPress: () => void;
  onClick: () => void;
  onClear: (() => void) | null;
};

const PickerButton = ({
  id,
  label,
  valueText,
  isEmpty,
  isOpen,
  isDisabled,
  isInvalid = false,
  icon,
  ref,
  onPress,
  onClick,
  onClear,
}: PickerButtonProps) => (
  <div className="relative flex min-w-0">
    <button
      ref={ref}
      id={id}
      type="button"
      aria-label={`${label}, ${valueText}`}
      aria-haspopup="dialog"
      aria-expanded={isOpen}
      disabled={isDisabled}
      onPointerDown={onPress}
      onClick={onClick}
      className={joinClassNames(
        'flex h-10 w-full min-w-0 items-center gap-2 rounded-[10px] border border-border-strong bg-background px-3 text-left text-sm text-foreground tabular-nums shadow-soft transition-[border-color,box-shadow] duration-150 hover:border-primary/40 focus-visible:border-primary focus-visible:ring-4 focus-visible:ring-primary/15 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50 aria-expanded:border-primary pointer-coarse:h-11 [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-muted-foreground max-[400px]:[&_svg]:hidden',
        onClear !== null && 'pr-10 pointer-coarse:pr-11',
        isEmpty && 'text-muted-foreground',
        isInvalid && 'border-danger text-danger',
      )}
    >
      {icon}
      <span className="truncate">{valueText}</span>
    </button>
    {onClear === null ? null : (
      <button
        type="button"
        aria-label={`Clear ${label.toLowerCase()}`}
        onClick={onClear}
        className="absolute inset-y-0 right-0 inline-flex w-10 items-center justify-center rounded-[10px] text-muted-foreground transition-colors duration-150 hover:text-foreground pointer-coarse:w-11 [&_svg]:size-4"
      >
        <X />
      </button>
    )}
  </div>
);

export default PickerButton;
