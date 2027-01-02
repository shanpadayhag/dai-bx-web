import type { ReactNode } from 'react';

type ItemDetailsPanelProps = {
  header: ReactNode;
  notice: ReactNode;
  place: ReactNode;
  due: ReactNode;
  properties: ReactNode;
  notes: ReactNode;
  steps: ReactNode;
  planning: ReactNode;
  automation: ReactNode;
  history: ReactNode;
};

const ItemDetailsPanel = ({
  header,
  notice,
  place,
  due,
  properties,
  notes,
  steps,
  planning,
  automation,
  history,
}: ItemDetailsPanelProps) => (
  <div className="@container grid grid-cols-[minmax(0,1fr)] content-start pb-4">
    {header}
    <div className="grid grid-cols-[minmax(0,1fr)] gap-5 px-4 pb-5 @md:px-6">
      {notice}
      {place}
      <div className="grid grid-cols-[minmax(0,1fr)] gap-3 empty:hidden @md:gap-2">
        {due}
        {properties}
      </div>
      {notes}
      {steps}
    </div>
    <div className="mx-4 grid grid-cols-[minmax(0,1fr)] divide-y divide-border border-y border-border empty:hidden @md:mx-6">
      {planning}
      {automation}
      {history}
    </div>
  </div>
);

export default ItemDetailsPanel;
