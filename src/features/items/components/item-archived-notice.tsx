import { Archive, ArchiveRestore } from 'lucide-react';
import Button from '@/core/components/atoms/button';
import type CardArchive from '@/features/board/entities/card-archive';
import { describeCardArchive } from '@/features/board/entities/card-archive';

type ItemArchivedNoticeProps = {
  cardArchive: CardArchive;
  calendarTimeZone: string;
  onRestore: () => void;
};

const ItemArchivedNotice = ({
  cardArchive,
  calendarTimeZone,
  onRestore,
}: ItemArchivedNoticeProps) => (
  <div className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl bg-surface-strong px-3.5 py-2.5">
    <p className="flex min-w-0 flex-1 items-center gap-2 text-[13px] text-foreground">
      <Archive aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
      {describeCardArchive(cardArchive, calendarTimeZone)}
    </p>
    <Button variant="secondary" size="sm" className="pointer-coarse:h-11" onClick={onRestore}>
      <ArchiveRestore />
      Restore
    </Button>
  </div>
);

export default ItemArchivedNotice;
