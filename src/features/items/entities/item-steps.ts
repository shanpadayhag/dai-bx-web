import type LinkedTask from '@/features/board/entities/linked-task';
import type { GroupTasks } from '@/features/tasks/entities/group-tasks';
import type TaskRecord from '@/features/tasks/entities/task-record';

type StepCounts = {
  stepCount: number;
  doneStepCount: number;
};

const byPosition = (firstRecord: TaskRecord, secondRecord: TaskRecord) =>
  firstRecord.position - secondRecord.position;

const stepsUnderTask = (
  { group, tasks }: Pick<GroupTasks, 'group' | 'tasks'>,
  parentTaskId: string | null,
): LinkedTask[] => {
  const recordsByParentId = new Map<string | null, TaskRecord[]>();
  for (const taskRecord of tasks) {
    const siblingRecords = recordsByParentId.get(taskRecord.parentId) ?? [];
    siblingRecords.push(taskRecord);
    recordsByParentId.set(taskRecord.parentId, siblingRecords);
  }
  const collectSteps = (parentId: string | null, depth: number): LinkedTask[] =>
    (recordsByParentId.get(parentId) ?? [])
      .sort(byPosition)
      .flatMap(({ id, name, isDone }) => [
        { id, name, isDone, groupId: group.id, groupName: group.name, depth },
        ...collectSteps(id, depth + 1),
      ]);
  return collectSteps(parentTaskId, 0);
};

const countSteps = (steps: readonly LinkedTask[]): StepCounts => {
  const directSteps = steps.filter((step) => step.depth === 0);
  return {
    stepCount: directSteps.length,
    doneStepCount: directSteps.filter((step) => step.isDone).length,
  };
};

const indexAfterBranch = (steps: readonly LinkedTask[], stepIndex: number): number => {
  const stepDepth = steps[stepIndex]?.depth ?? 0;
  const nextIndex = steps.findIndex(
    (step, candidateIndex) => candidateIndex > stepIndex && step.depth <= stepDepth,
  );
  return nextIndex === -1 ? steps.length : nextIndex;
};

const ancestorIndexes = (steps: readonly LinkedTask[], stepIndex: number): Set<number> => {
  const foundIndexes = new Set<number>();
  let shallowestDepth = steps[stepIndex]?.depth ?? 0;
  for (let candidateIndex = stepIndex - 1; candidateIndex >= 0; candidateIndex -= 1) {
    const candidateDepth = steps[candidateIndex]?.depth ?? 0;
    if (candidateDepth >= shallowestDepth) continue;
    foundIndexes.add(candidateIndex);
    shallowestDepth = candidateDepth;
  }
  return foundIndexes;
};

const withStepDone = (
  steps: readonly LinkedTask[],
  stepId: string,
  isDone: boolean,
): LinkedTask[] => {
  const stepIndex = steps.findIndex((step) => step.id === stepId);
  if (stepIndex === -1) return [...steps];
  const branchEnd = indexAfterBranch(steps, stepIndex);
  const reopenedIndexes = ancestorIndexes(steps, stepIndex);
  return steps.map((step, candidateIndex) => {
    if (isDone) {
      const isInBranch = candidateIndex >= stepIndex && candidateIndex < branchEnd;
      return isInBranch ? { ...step, isDone: true } : step;
    }
    return candidateIndex === stepIndex || reopenedIndexes.has(candidateIndex)
      ? { ...step, isDone: false }
      : step;
  });
};

const withStepName = (
  steps: readonly LinkedTask[],
  stepId: string,
  stepName: string,
): LinkedTask[] => steps.map((step) => (step.id === stepId ? { ...step, name: stepName } : step));

export type { StepCounts };
export { countSteps, stepsUnderTask, withStepDone, withStepName };
