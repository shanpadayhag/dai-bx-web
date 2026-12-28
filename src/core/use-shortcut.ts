import { useEffect } from 'react';
import { isPanelOpen } from '@/core/popover';

const EDITABLE_SELECTOR =
  'input, textarea, select, [contenteditable]:not([contenteditable="false"])';

const isTyping = (keyEvent: KeyboardEvent) =>
  keyEvent.isComposing ||
  (keyEvent.target instanceof Element && keyEvent.target.closest(EDITABLE_SELECTOR) !== null);

const hasModifier = (keyEvent: KeyboardEvent) =>
  keyEvent.metaKey || keyEvent.ctrlKey || keyEvent.altKey || keyEvent.shiftKey;

const useShortcut = (shortcutKey: string, onPress: () => void) => {
  useEffect(() => {
    const handleKeyDown = (keyEvent: KeyboardEvent) => {
      if (keyEvent.key.toLowerCase() !== shortcutKey || keyEvent.repeat) return;
      if (keyEvent.defaultPrevented || hasModifier(keyEvent) || isTyping(keyEvent)) return;
      if (isPanelOpen()) return;
      keyEvent.preventDefault();
      onPress();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onPress, shortcutKey]);
};

export default useShortcut;
