import { useEffect } from 'react';

const BOARD_CHANGED_EVENT_NAME = 'daibx:board-changed';

const announceBoardChanged = () => window.dispatchEvent(new Event(BOARD_CHANGED_EVENT_NAME));

const useBoardChanged = (onBoardChanged: () => void) => {
  useEffect(() => {
    window.addEventListener(BOARD_CHANGED_EVENT_NAME, onBoardChanged);
    return () => window.removeEventListener(BOARD_CHANGED_EVENT_NAME, onBoardChanged);
  }, [onBoardChanged]);
};

export { announceBoardChanged };
export default useBoardChanged;
