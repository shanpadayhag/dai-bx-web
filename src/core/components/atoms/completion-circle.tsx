import { Check } from 'lucide-react';
import joinClassNames from '@/core/class-names';

type CompletionCircleProps = {
  isDone: boolean;
  label: string;
  className?: string;
  onToggle?: () => void;
};

const CompletionCircle = ({ isDone, label, className, onToggle }: CompletionCircleProps) => (
  <button
    type="button"
    role="checkbox"
    aria-checked={isDone}
    aria-label={label}
    onClick={onToggle}
    className={joinClassNames(
      'group/circle inline-flex size-8 shrink-0 items-center justify-center rounded-full focus-visible:ring-4 focus-visible:ring-primary/25 focus-visible:outline-none pointer-coarse:size-11',
      className,
    )}
  >
    <span
      className={joinClassNames(
        'inline-flex size-[18px] items-center justify-center rounded-full border-[1.5px] transition-colors duration-150',
        isDone
          ? 'border-primary bg-primary text-primary-foreground'
          : 'border-border-strong text-transparent group-hover/circle:border-primary group-hover/circle:text-primary/60',
      )}
    >
      <Check className="size-3" strokeWidth={3} />
    </span>
  </button>
);

export default CompletionCircle;
