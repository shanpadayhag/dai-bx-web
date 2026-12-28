import { CheckCheck } from 'lucide-react';
import Button from '@/core/components/atoms/button';

type AllDoneStateProps = {
  doneCount: number;
  onShowDoneTasks: () => void;
};

const AllDoneState = ({ doneCount, onShowDoneTasks }: AllDoneStateProps) => (
  <div className="grid justify-items-center gap-2 px-6 py-10 text-center">
    <span className="inline-flex size-9 items-center justify-center rounded-xl bg-success-soft text-success">
      <CheckCheck className="size-4.5" />
    </span>
    <p className="text-sm font-medium text-foreground">Everything here is done</p>
    <Button
      variant="secondary"
      size="sm"
      className="mt-1 pointer-coarse:h-11"
      onClick={onShowDoneTasks}
    >
      {doneCount === 1 ? 'Show the done task' : `Show the ${doneCount} done tasks`}
    </Button>
  </div>
);

export default AllDoneState;
