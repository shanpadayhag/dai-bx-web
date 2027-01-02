import { Eye, EyeOff, KanbanSquare, Settings2, Trash2, Unlink } from 'lucide-react';
import MenuItem from '@/core/components/molecules/menu-item';
import PopoverMenu, { MenuSeparator } from '@/core/components/molecules/popover-menu';

type GroupActionsMenuProps = {
  menuId: string;
  isHidden: boolean;
  onOpenSettings: () => void;
  onHide: () => void;
  onShow: () => void;
  onPutOnBoard: (() => void) | null;
  onTakeOffBoard: (() => void) | null;
  onDelete: () => void;
};

const GroupActionsMenu = ({
  menuId,
  isHidden,
  onOpenSettings,
  onHide,
  onShow,
  onPutOnBoard,
  onTakeOffBoard,
  onDelete,
}: GroupActionsMenuProps) => (
  <PopoverMenu id={menuId} label="Group actions">
    <MenuItem icon={<Settings2 />} label="Group settings" onChoose={onOpenSettings} />
    {isHidden ? (
      <MenuItem icon={<Eye />} label="Show again" onChoose={onShow} />
    ) : (
      <MenuItem icon={<EyeOff />} label="Hide group" onChoose={onHide} />
    )}
    {onPutOnBoard === null ? null : (
      <MenuItem icon={<KanbanSquare />} label="Put on the board…" onChoose={onPutOnBoard} />
    )}
    {onTakeOffBoard === null ? null : (
      <MenuItem icon={<Unlink />} label="Take off the board" onChoose={onTakeOffBoard} />
    )}
    <MenuSeparator />
    <MenuItem icon={<Trash2 />} label="Delete group" tone="danger" onChoose={onDelete} />
  </PopoverMenu>
);

export default GroupActionsMenu;
