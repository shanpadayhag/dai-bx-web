import { Plus } from 'lucide-react';
import Kbd from '@/core/components/atoms/kbd';

type NewTaskButtonProps = {
  isDisabled?: boolean;
  onPress?: () => void;
};

const NewTaskButton = ({ isDisabled = false, onPress }: NewTaskButtonProps) => (
  <button
    type="button"
    disabled={isDisabled}
    onClick={onPress}
    className="flex h-9 items-center gap-2 rounded-[10px] border border-border-strong bg-background px-2.5 text-sm text-muted-foreground shadow-soft transition-colors duration-150 hover:border-primary/40 hover:text-foreground disabled:pointer-events-none"
  >
    <Plus className="size-4 text-primary" />
    <span className="flex-1 text-left">New task</span>
    <Kbd>N</Kbd>
  </button>
);

export default NewTaskButton;
