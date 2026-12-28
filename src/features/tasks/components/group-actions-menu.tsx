import { Eye, EyeOff, Settings2, Trash2 } from 'lucide-react';
import MenuItem from '@/core/components/molecules/menu-item';
import PopoverMenu, { MenuSeparator } from '@/core/components/molecules/popover-menu';

type GroupActionsMenuProps = {
  menuId: string;
  isHidden: boolean;
  onOpenSettings: () => void;
  onHide: () => void;
  onShow: () => void;
  onDelete: () => void;
};

const GroupActionsMenu = ({
  menuId,
  isHidden,
  onOpenSettings,
  onHide,
  onShow,
  onDelete,
}: GroupActionsMenuProps) => (
  <PopoverMenu id={menuId} label="Group actions">
    <MenuItem icon={<Settings2 />} label="Group settings" onChoose={onOpenSettings} />
    {isHidden ? (
      <MenuItem icon={<Eye />} label="Show again" onChoose={onShow} />
    ) : (
      <MenuItem icon={<EyeOff />} label="Hide group" onChoose={onHide} />
    )}
    <MenuSeparator />
    <MenuItem icon={<Trash2 />} label="Delete group" tone="danger" onChoose={onDelete} />
  </PopoverMenu>
);

export default GroupActionsMenu;
