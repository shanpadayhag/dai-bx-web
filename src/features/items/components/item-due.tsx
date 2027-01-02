import DateField from '@/core/components/molecules/date-field';
import TimeField from '@/core/components/molecules/time-field';
import { isCardDueOverdue } from '@/features/board/entities/card-due';
import ItemRow from '@/features/items/components/item-row';
import type { TaskDue } from '@/features/tasks/entities/task-planning';

type ItemDueProps = {
  due: TaskDue | null;
  isDone: boolean;
  now: Date;
  onChangeDue: (due: TaskDue | null) => void;
};

const ItemDue = ({ due, isDone, now, onChangeDue }: ItemDueProps) => {
  const isOverdue =
    due !== null && !isDone && isCardDueOverdue({ dueDate: due.date, dueTime: due.time }, now);

  return (
    <ItemRow label="Due" htmlFor="item-due-date">
      <div className="grid grid-cols-2 gap-1.5">
        <DateField
          id="item-due-date"
          label="Due date"
          value={due?.date ?? ''}
          isInvalid={isOverdue}
          isClearable
          onCommit={(dueDate) =>
            onChangeDue(dueDate === '' ? null : { date: dueDate, time: due?.time ?? null })
          }
        />
        <TimeField
          id="item-due-time"
          label="Due time"
          value={due?.time ?? ''}
          minuteStep={1}
          isClearable
          isDisabled={due === null}
          onCommit={(dueTime) => {
            if (due !== null) {
              onChangeDue({ date: due.date, time: dueTime === '' ? null : dueTime });
            }
          }}
        />
      </div>
      {isOverdue ? (
        <p className="text-xs font-medium text-danger @md:col-start-2">Overdue</p>
      ) : null}
    </ItemRow>
  );
};

export default ItemDue;
