import { describeRepeatRule } from '@/core/repeat-rule';
import type CardSchedule from '@/features/board/entities/card-schedule';
import {
  formatLocalStartClock,
  formatLocalStartDay,
} from '@/features/board/entities/card-schedule';
import type CardTriggers from '@/features/board/entities/card-triggers';
import type { CardTriggerTarget } from '@/features/board/entities/card-triggers';

const DELETED_COLUMN_NAME = 'a deleted column';

const startingLowerCase = (text: string) => `${text.charAt(0).toLowerCase()}${text.slice(1)}`;

const describeScheduleMove = ({
  targetListName,
  repeatRule,
  localStart,
  isPaused,
}: CardSchedule): string => {
  const ruleText =
    repeatRule === null
      ? `on ${formatLocalStartDay(localStart)}`
      : startingLowerCase(describeRepeatRule(repeatRule, localStart.slice(0, 10)));
  const pausedText = isPaused ? ' (paused)' : '';
  return `Moves to ${targetListName ?? DELETED_COLUMN_NAME} ${ruleText} at ${formatLocalStartClock(localStart)}${pausedText}`;
};

const describeTriggerMove = (triggerTarget: CardTriggerTarget, momentText: string): string =>
  `Moves to ${triggerTarget.listName ?? DELETED_COLUMN_NAME} when ${momentText}`;

const describeAutomation = (schedules: readonly CardSchedule[], triggers: CardTriggers): string => {
  const [firstSchedule] = schedules;
  const scheduleTexts =
    firstSchedule === undefined
      ? []
      : schedules.length === 1
        ? [describeScheduleMove(firstSchedule)]
        : [`${schedules.length} schedules`];
  return [
    ...scheduleTexts,
    ...(triggers.started === null ? [] : [describeTriggerMove(triggers.started, 'started')]),
    triggers.finished === null
      ? 'Stays here when done'
      : describeTriggerMove(triggers.finished, 'done'),
  ].join(' · ');
};

export default describeAutomation;
