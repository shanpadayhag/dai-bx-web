import { useEffect, type RefObject } from 'react';

const useKeyboardInset = (panelRef: RefObject<HTMLElement | null>) => {
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    const liftAboveKeyboard = () => {
      const keyboardHeight = window.innerHeight - viewport.height - viewport.offsetTop;
      panelRef.current?.style.setProperty('--keyboard-inset', `${Math.max(keyboardHeight, 0)}px`);
    };
    viewport.addEventListener('resize', liftAboveKeyboard);
    viewport.addEventListener('scroll', liftAboveKeyboard);
    return () => {
      viewport.removeEventListener('resize', liftAboveKeyboard);
      viewport.removeEventListener('scroll', liftAboveKeyboard);
    };
  }, [panelRef]);
};

export default useKeyboardInset;
