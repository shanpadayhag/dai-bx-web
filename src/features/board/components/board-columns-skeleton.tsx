import Skeleton from '@/core/components/atoms/skeleton';
import BoardCardTileSkeleton from '@/features/board/components/board-card-tile-skeleton';

const COLUMN_CARD_COUNTS = [3, 2, 4] as const;

const BoardColumnsSkeleton = () => (
  <div
    aria-hidden="true"
    className="-mx-4 overflow-hidden px-4 pb-4 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8"
  >
    <div className="flex w-max items-start gap-3">
      {COLUMN_CARD_COUNTS.map((cardCount, columnIndex) => (
        <div
          key={cardCount}
          className={`w-[272px] shrink-0 gap-2 rounded-2xl bg-surface-strong/70 p-2 ${columnIndex === 0 ? 'grid' : 'hidden sm:grid'}`}
        >
          <div className="flex h-8 items-center pl-2">
            <Skeleton className="h-3 w-20 bg-border-strong" />
          </div>
          <ul className="grid content-start gap-2">
            {Array.from({ length: cardCount }, (_, cardIndex) => (
              <BoardCardTileSkeleton key={cardIndex} hasOptions={cardIndex % 2 === 0} />
            ))}
          </ul>
          <span className="h-9" />
        </div>
      ))}
    </div>
  </div>
);

export default BoardColumnsSkeleton;
