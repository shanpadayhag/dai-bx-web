import type CardHistoryPage from '@/features/board/entities/card-history-page';
import CardHistoryList from '@/features/items/components/card-history-list';
import ItemPart from '@/features/items/components/item-part';

type ItemHistoryProps = {
  historyPage: CardHistoryPage | null;
  calendarTimeZone: string;
  onLoadHistory: (olderThanMoveId: string | null) => void;
};

const ItemHistory = ({ historyPage, calendarTimeZone, onLoadHistory }: ItemHistoryProps) => (
  <ItemPart
    title="History"
    onOpen={() => {
      if (historyPage === null) onLoadHistory(null);
    }}
  >
    <CardHistoryList
      historyPage={historyPage}
      calendarTimeZone={calendarTimeZone}
      onLoadHistory={onLoadHistory}
    />
  </ItemPart>
);

export default ItemHistory;
