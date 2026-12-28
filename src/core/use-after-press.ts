import { useCallback, useEffect, useRef } from 'react';

const useAfterPress = () => {
  const isPressingRef = useRef(false);

  useEffect(() => {
    const startPress = () => {
      isPressingRef.current = true;
    };
    const endPress = () => {
      isPressingRef.current = false;
    };
    window.addEventListener('pointerdown', startPress, true);
    window.addEventListener('pointerup', endPress, true);
    window.addEventListener('pointercancel', endPress, true);
    return () => {
      window.removeEventListener('pointerdown', startPress, true);
      window.removeEventListener('pointerup', endPress, true);
      window.removeEventListener('pointercancel', endPress, true);
    };
  }, []);

  return useCallback((runStep: () => void) => {
    if (!isPressingRef.current) {
      runStep();
      return;
    }
    const runOnceReleased = () => {
      window.removeEventListener('pointerup', runOnceReleased);
      window.removeEventListener('pointercancel', runOnceReleased);
      window.setTimeout(runStep, 0);
    };
    window.addEventListener('pointerup', runOnceReleased);
    window.addEventListener('pointercancel', runOnceReleased);
  }, []);
};

export default useAfterPress;
