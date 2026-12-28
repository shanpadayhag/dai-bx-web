import { useCallback, useRef, useState } from 'react';

const usePicker = () => {
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const fieldRef = useRef<HTMLButtonElement>(null);
  const wasOpenOnPressRef = useRef(false);

  const closePicker = useCallback(() => {
    setIsPickerOpen(false);
    fieldRef.current?.focus({ preventScroll: true });
  }, []);

  const hidePicker = useCallback(() => setIsPickerOpen(false), []);

  const handleDismiss = useCallback(() => {
    setIsPickerOpen(false);
    const focusedElement = document.activeElement;
    const isFocusElsewhere =
      focusedElement !== null &&
      focusedElement !== document.body &&
      focusedElement.closest('.picker-panel') === null;
    if (!isFocusElsewhere) fieldRef.current?.focus({ preventScroll: true });
  }, []);

  const handleFieldPress = useCallback(() => {
    wasOpenOnPressRef.current = isPickerOpen;
  }, [isPickerOpen]);

  const handleFieldClick = useCallback(() => {
    setIsPickerOpen(!wasOpenOnPressRef.current);
    wasOpenOnPressRef.current = false;
  }, []);

  return {
    isPickerOpen,
    fieldRef,
    closePicker,
    hidePicker,
    handleDismiss,
    handleFieldPress,
    handleFieldClick,
  };
};

export default usePicker;
