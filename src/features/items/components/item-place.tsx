import { FolderOpen, KanbanSquare } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import Button from '@/core/components/atoms/button';

type PlaceLink = {
  text: string;
  href: string | null;
};

type ItemPlaceProps = {
  group: PlaceLink | null;
  board: PlaceLink | null;
  onPutInGroup: (() => void) | null;
  onPutOnBoard: (() => void) | null;
};

type PlaceLineProps = {
  label: string;
  icon: ReactNode;
  place: PlaceLink | null;
  emptyText: string;
  actionText: string;
  onAct: (() => void) | null;
};

const PlaceLine = ({ label, icon, place, emptyText, actionText, onAct }: PlaceLineProps) =>
  place === null && onAct === null ? null : (
    <div className="flex min-h-8 items-center gap-2 text-sm pointer-coarse:min-h-11 [&_svg]:size-4 [&_svg]:shrink-0">
      <span aria-hidden="true" className="text-muted-foreground">
        {icon}
      </span>
      <span className="sr-only">{label}: </span>
      {place === null ? (
        <>
          <span className="min-w-0 flex-1 text-muted-foreground">{emptyText}</span>
          <Button
            variant="secondary"
            size="sm"
            className="pointer-coarse:h-11"
            onClick={onAct ?? undefined}
          >
            {actionText}
          </Button>
        </>
      ) : place.href === null ? (
        <span className="min-w-0 truncate text-foreground">{place.text}</span>
      ) : (
        <Link
          href={place.href}
          className="inline-flex min-w-0 items-center rounded-md text-foreground underline decoration-border-strong underline-offset-4 hover:text-primary hover:decoration-current focus-visible:ring-4 focus-visible:ring-primary/25 focus-visible:outline-none pointer-coarse:min-h-11"
        >
          <span className="truncate">{place.text}</span>
        </Link>
      )}
    </div>
  );

const ItemPlace = ({ group, board, onPutInGroup, onPutOnBoard }: ItemPlaceProps) => (
  <div className="grid gap-1 empty:hidden">
    <PlaceLine
      label="Group"
      icon={<FolderOpen />}
      place={group}
      emptyText="A card on its own, not on the Tasks page"
      actionText="Put in a group"
      onAct={onPutInGroup}
    />
    <PlaceLine
      label="Board"
      icon={<KanbanSquare />}
      place={board}
      emptyText="Not on a board"
      actionText="Put on the board"
      onAct={onPutOnBoard}
    />
  </div>
);

export default ItemPlace;
