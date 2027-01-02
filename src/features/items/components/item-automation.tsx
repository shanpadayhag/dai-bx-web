import CardMovesSection from '@/features/board/components/card-moves-section';
import CardScheduleSection from '@/features/board/components/card-schedule-section';
import type BoardList from '@/features/board/entities/board-list';
import describeAutomation from '@/features/board/entities/describe-automation';
import ItemPart from '@/features/items/components/item-part';
import {
  SCHEDULE_FORM_DIALOG_ID,
  type CardItemEvents,
} from '@/features/items/events/use-card-item';
import type { CardItemStates } from '@/features/items/states/use-card-item-states';

type ItemAutomationProps = {
  cardTitle: string;
  lists: readonly BoardList[];
  states: CardItemStates;
  events: CardItemEvents;
  calendarTimeZone: string;
  now: Date;
};

const ItemAutomation = ({
  cardTitle,
  lists,
  states,
  events,
  calendarTimeZone,
  now,
}: ItemAutomationProps) => {
  const { openCardSchedules, openCardTriggers } = states;
  return (
    <ItemPart
      title="Automation"
      closedLine={
        openCardSchedules === null || openCardTriggers === null
          ? undefined
          : describeAutomation(openCardSchedules, openCardTriggers)
      }
    >
      <CardMovesSection
        triggers={openCardTriggers}
        lists={lists}
        onChangeTrigger={(triggerKind, listId) =>
          void events.handleChangeTrigger(triggerKind, listId)
        }
      />
      <CardScheduleSection
        formDialogId={SCHEDULE_FORM_DIALOG_ID}
        cardTitle={cardTitle}
        schedules={openCardSchedules}
        runsPages={states.scheduleRunsPages}
        lists={lists}
        categories={states.scheduleCategories ?? []}
        calendarTimeZone={calendarTimeZone}
        now={now}
        isSubmitting={states.isSavingSchedule}
        onSubmitSchedule={(scheduleId, submitEvent) =>
          void events.handleSubmitSchedule(scheduleId, submitEvent)
        }
        onSetPaused={(scheduleId, isPaused) =>
          void events.handleSetSchedulePaused(scheduleId, isPaused)
        }
        onRunNow={(scheduleId) => void events.handleRunScheduleNow(scheduleId)}
        onDelete={(scheduleId) => void events.handleDeleteSchedule(scheduleId)}
        onLoadRuns={(scheduleId, olderThan) =>
          void events.handleLoadScheduleRuns(scheduleId, olderThan)
        }
      />
    </ItemPart>
  );
};

export default ItemAutomation;
