'use client';

import { useLayoutEffect } from 'react';
import { Toaster, useSonner } from 'sonner';
import hidePopover, { isPanelOpen, showPopover } from '@/core/popover';

const MESSAGE_LAYER_ID = 'message-layer';

const MessageToaster = () => {
  const { toasts } = useSonner();
  const newestToastId = toasts[0]?.id;

  useLayoutEffect(() => {
    if (newestToastId !== undefined && isPanelOpen()) hidePopover(MESSAGE_LAYER_ID);
    showPopover(MESSAGE_LAYER_ID);
  }, [newestToastId]);

  return (
    <div
      id={MESSAGE_LAYER_ID}
      popover="manual"
      className="inset-auto m-0 size-0 overflow-visible border-0 bg-transparent p-0"
    >
      <Toaster theme="system" position="bottom-right" closeButton />
    </div>
  );
};

export default MessageToaster;
