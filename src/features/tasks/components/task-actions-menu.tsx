import { ArrowDown, ArrowUp, MoveRight, PanelRightOpen, Trash2 } from 'lucide-react';
import MenuItem from '@/core/components/molecules/menu-item';
import PopoverMenu, { MenuSeparator } from '@/core/components/molecules/popover-menu';

type TaskActionsMenuProps = {
  menuId: string;
  isFirstInList: boolean;
  isLastInList: boolean;
  onOpenDetails: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onMoveTo: () => void;
  onDelete: () => void;
};

const TaskActionsMenu = ({
  menuId,
  isFirstInList,
  isLastInList,
  onOpenDetails,
  onMoveUp,
  onMoveDown,
  onMoveTo,
  onDelete,
}: TaskActionsMenuProps) => (
  <PopoverMenu id={menuId} label="Task actions">
    <MenuItem icon={<PanelRightOpen />} label="Open details" onChoose={onOpenDetails} />
    <MenuItem icon={<ArrowUp />} label="Move up" isDisabled={isFirstInList} onChoose={onMoveUp} />
    <MenuItem
      icon={<ArrowDown />}
      label="Move down"
      isDisabled={isLastInList}
      onChoose={onMoveDown}
    />
    <MenuItem icon={<MoveRight />} label="Move to…" onChoose={onMoveTo} />
    <MenuSeparator />
    <MenuItem icon={<Trash2 />} label="Delete" tone="danger" onChoose={onDelete} />
  </PopoverMenu>
);

export default TaskActionsMenu;
