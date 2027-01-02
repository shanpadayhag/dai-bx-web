import { ArrowUpRight, Plus } from 'lucide-react';
import { useRef, useState, type FormEvent } from 'react';
import joinClassNames from '@/core/class-names';
import Button from '@/core/components/atoms/button';
import CompletionCircle from '@/core/components/atoms/completion-circle';
import Input from '@/core/components/atoms/input';
import LoadingStatus from '@/core/components/molecules/loading-status';
import { LinkedTasksSkeleton } from '@/features/board/components/card-panel-skeletons';
import type LinkedTask from '@/features/board/entities/linked-task';
import { countSteps } from '@/features/items/entities/item-steps';
import useDraftText from '@/features/tasks/events/use-draft-text';

type StepCallbacks = {
  onToggleStep: (stepId: string, isDone: boolean) => void;
  onRenameStep: (stepId: string, stepName: string) => void;
  onOpenStep: (step: LinkedTask) => void;
};

type ItemStepsProps = StepCallbacks & {
  steps: readonly LinkedTask[] | null;
  hint: string | null;
  onAddStep: (stepName: string) => boolean | Promise<boolean>;
};

const INDENT_REM_PER_LEVEL = 1.25;
const DEEPEST_INDENT = 4;

const StepRow = ({
  step,
  onToggleStep,
  onRenameStep,
  onOpenStep,
}: StepCallbacks & { step: LinkedTask }) => {
  const nameField = useDraftText<HTMLInputElement>(step.name, (enteredName) => {
    const nextName = enteredName.trim();
    if (nextName !== '' && nextName !== step.name) onRenameStep(step.id, nextName);
  });

  return (
    <li
      className="flex items-center"
      style={{ paddingLeft: `${Math.min(step.depth, DEEPEST_INDENT) * INDENT_REM_PER_LEVEL}rem` }}
    >
      <CompletionCircle
        isDone={step.isDone}
        label={`Mark ${step.name} as done`}
        className="-ml-1.5 pointer-coarse:-ml-3"
        onToggle={() => onToggleStep(step.id, !step.isDone)}
      />
      <input
        {...nameField}
        maxLength={500}
        aria-label={`Name of ${step.name}`}
        className={joinClassNames(
          'h-8 min-w-0 flex-1 truncate rounded-lg border border-transparent bg-transparent px-1.5 text-sm hover:border-border focus-visible:border-primary focus-visible:ring-4 focus-visible:ring-primary/15 focus-visible:outline-none pointer-coarse:h-11',
          step.isDone
            ? 'text-muted-foreground line-through decoration-border-strong'
            : 'text-foreground',
        )}
      />
      <button
        type="button"
        aria-label={`Open ${step.name}`}
        title={`Open ${step.name}`}
        onClick={() => onOpenStep(step)}
        className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-surface-strong hover:text-foreground focus-visible:ring-4 focus-visible:ring-primary/25 focus-visible:outline-none pointer-coarse:size-11 [&_svg]:size-4"
      >
        <ArrowUpRight aria-hidden="true" />
      </button>
    </li>
  );
};

const ItemSteps = ({ steps, hint, onAddStep, ...stepCallbacks }: ItemStepsProps) => {
  const [isAdding, setIsAdding] = useState(false);
  const newStepRef = useRef<HTMLInputElement>(null);
  const { stepCount, doneStepCount } = countSteps(steps ?? []);

  const handleSubmit = async (submitEvent: FormEvent<HTMLFormElement>) => {
    submitEvent.preventDefault();
    const stepInput = newStepRef.current;
    const stepName = stepInput?.value.trim() ?? '';
    if (stepInput === null || stepName === '' || isAdding) return;
    setIsAdding(true);
    if (await onAddStep(stepName)) stepInput.value = '';
    setIsAdding(false);
    stepInput.focus();
  };

  return (
    <section
      className="grid grid-cols-[minmax(0,1fr)] gap-1.5"
      aria-labelledby="item-steps-heading"
    >
      <div className="flex min-h-8 items-center justify-between">
        <h3 id="item-steps-heading" className="text-[13px] font-semibold text-foreground">
          Steps
        </h3>
        {stepCount === 0 ? null : (
          <span className="text-xs text-muted-foreground tabular-nums">
            {doneStepCount} of {stepCount} done
          </span>
        )}
      </div>
      {steps === null ? (
        <LoadingStatus label="Loading steps">
          <LinkedTasksSkeleton />
        </LoadingStatus>
      ) : (
        <>
          {steps.length === 0 ? null : (
            <ul aria-label="Steps" className="grid grid-cols-[minmax(0,1fr)]">
              {steps.map((step) => (
                <StepRow key={step.id} step={step} {...stepCallbacks} />
              ))}
            </ul>
          )}
          <form className="flex gap-2" onSubmit={(submitEvent) => void handleSubmit(submitEvent)}>
            <Input
              ref={newStepRef}
              aria-label="New step"
              placeholder="Add a step"
              maxLength={500}
              autoComplete="off"
              enterKeyHint="done"
              className="h-9 min-w-0 flex-1 pointer-coarse:h-11"
            />
            <Button
              type="submit"
              variant="secondary"
              aria-busy={isAdding}
              className="pointer-coarse:h-11"
            >
              <Plus />
              Add
            </Button>
          </form>
          {hint === null ? null : <p className="text-xs text-muted-foreground">{hint}</p>}
        </>
      )}
    </section>
  );
};

export default ItemSteps;
