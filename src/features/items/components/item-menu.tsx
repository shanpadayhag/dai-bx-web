import {
  Archive,
  ArchiveRestore,
  ArrowDown,
  ArrowUp,
  FolderInput,
  KanbanSquare,
  MoveRight,
  ListX,
  Trash2,
  Unlink,
} from 'lucide-react';
import type { ReactNode } from 'react';
import MenuItem from '@/core/components/molecules/menu-item';
import PopoverMenu, { MenuSeparator } from '@/core/components/molecules/popover-menu';
import hidePopover from '@/core/popover';

type ItemAction = (() => void) | null | undefined;

type ItemMenuProps = {
  menuId: string;
  deleteLabel: string;
  isFirst?: boolean;
  isLast?: boolean;
  onMoveUp?: ItemAction;
  onMoveDown?: ItemAction;
  onMoveTo: ItemAction;
  onPutOnBoard?: ItemAction;
  onTakeOffBoard?: ItemAction;
  onPutInGroup?: ItemAction;
  onKeepOnlyCard?: ItemAction;
  onArchive?: ItemAction;
  onRestore?: ItemAction;
  onDelete: () => void;
};

const ItemMenu = ({
  menuId,
  deleteLabel,
  isFirst = false,
  isLast = false,
  onMoveUp,
  onMoveDown,
  onMoveTo,
  onPutOnBoard,
  onTakeOffBoard,
  onPutInGroup,
  onKeepOnlyCard,
  onArchive,
  onRestore,
  onDelete,
}: ItemMenuProps) => {
  const menuItemFor = (
    label: string,
    icon: ReactNode,
    itemAction: ItemAction,
    isDisabled = false,
  ) =>
    itemAction == null ? null : (
      <MenuItem
        icon={icon}
        label={label}
        isDisabled={isDisabled}
        onChoose={() => {
          hidePopover(menuId);
          itemAction();
        }}
      />
    );

  return (
    <PopoverMenu id={menuId} label="Item actions">
      {menuItemFor('Move up', <ArrowUp />, onMoveUp, isFirst)}
      {menuItemFor('Move down', <ArrowDown />, onMoveDown, isLast)}
      {menuItemFor('Move to…', <MoveRight />, onMoveTo)}
      {menuItemFor('Put in a group…', <FolderInput />, onPutInGroup)}
      {menuItemFor('Put on the board…', <KanbanSquare />, onPutOnBoard)}
      {menuItemFor('Take off the board', <Unlink />, onTakeOffBoard)}
      {menuItemFor('Keep only the card', <ListX />, onKeepOnlyCard)}
      {menuItemFor('Archive', <Archive />, onArchive)}
      {menuItemFor('Restore', <ArchiveRestore />, onRestore)}
      <MenuSeparator />
      <MenuItem
        icon={<Trash2 />}
        label={deleteLabel}
        tone="danger"
        onChoose={() => {
          hidePopover(menuId);
          onDelete();
        }}
      />
    </PopoverMenu>
  );
};

export default ItemMenu;
