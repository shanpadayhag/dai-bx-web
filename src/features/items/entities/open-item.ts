import { arrangeCardDetail } from '@/features/board/entities/board-arrangement';
import type BoardRecord from '@/features/board/entities/board-record';
import { cardArchiveFromRecord } from '@/features/board/entities/card-archive';
import type CardArchive from '@/features/board/entities/card-archive';
import type CardDetail from '@/features/board/entities/card-detail';
import type CardDetailRecord from '@/features/board/entities/card-detail-record';

type OpenItem = CardDetail & {
  isLoaded: boolean;
  cardArchive: CardArchive | null;
};

const openItemOf = (
  shownBoard: BoardRecord | null,
  openCardId: string | null,
  openCardDetail: CardDetailRecord | null,
): OpenItem | null => {
  if (shownBoard === null || openCardId === null) return null;
  const loadedDetail = openCardDetail?.card.id === openCardId ? openCardDetail : null;
  const archiveRecord = loadedDetail?.archived ?? null;
  const cardRecord =
    shownBoard.cards.find((boardCard) => boardCard.id === openCardId) ??
    (archiveRecord === null ? undefined : loadedDetail?.card);
  if (cardRecord === undefined) return null;
  const cardDetail = arrangeCardDetail(
    {
      card: cardRecord,
      notes: loadedDetail?.notes ?? '',
      linkedTasks: loadedDetail?.linkedTasks ?? [],
    },
    shownBoard,
  );
  if (cardDetail === null) return null;
  return {
    ...cardDetail,
    isLoaded: loadedDetail !== null,
    cardArchive: archiveRecord === null ? null : cardArchiveFromRecord(archiveRecord),
  };
};

export type { OpenItem };
export default openItemOf;
