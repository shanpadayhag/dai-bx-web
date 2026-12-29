type MoveEffects = {
  moveId: string;
  startedClock: boolean;
  stoppedClockCount: number;
  completedTaskCount: number;
};

const taskCount = (count: number) => (count === 1 ? '1 task' : `${count} tasks`);

export const describeMoveEffects = (moveEffects: MoveEffects): string => {
  const { startedClock, stoppedClockCount, completedTaskCount } = moveEffects;
  const effectTexts = [
    ...(stoppedClockCount === 0
      ? []
      : [stoppedClockCount === 1 ? 'clock stopped' : `${stoppedClockCount} clocks stopped`]),
    ...(completedTaskCount === 0 ? [] : [`${taskCount(completedTaskCount)} done`]),
    ...(startedClock ? ['clock started'] : []),
  ];
  const effectSummary = effectTexts.join(' · ');
  return `${effectSummary.charAt(0).toUpperCase()}${effectSummary.slice(1)}`;
};

export const describePastMoveEffects = (moveEffects: MoveEffects): string => {
  const { startedClock, stoppedClockCount, completedTaskCount } = moveEffects;
  return [
    ...(stoppedClockCount === 0
      ? []
      : [stoppedClockCount === 1 ? 'stopped the clock' : `stopped ${stoppedClockCount} clocks`]),
    ...(completedTaskCount === 0 ? [] : [`marked ${taskCount(completedTaskCount)} done`]),
    ...(startedClock ? ['started the clock'] : []),
  ].join(' · ');
};

export default MoveEffects;
