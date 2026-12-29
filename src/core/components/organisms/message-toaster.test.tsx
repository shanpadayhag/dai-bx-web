import { act, render, screen } from '@testing-library/react';
import { toast } from 'sonner';
import { afterEach, expect, test, vi } from 'vitest';
import MessageToaster from '@/core/components/organisms/message-toaster';
import PopoverPanel from '@/core/components/molecules/popover-panel';
import { showPopover } from '@/core/popover';

afterEach(() => {
  toast.dismiss();
  vi.restoreAllMocks();
});

test('a message is lifted above the panel that is open, and stays put when none is', async () => {
  render(
    <>
      <PopoverPanel id="open-panel" label="Card details">
        A card
      </PopoverPanel>
      <MessageToaster />
    </>,
  );
  const shownLayers = vi.spyOn(HTMLElement.prototype, 'showPopover');

  act(() => void toast('Clock started'));
  expect(await screen.findByText('Clock started')).toBeInTheDocument();
  expect(shownLayers).not.toHaveBeenCalled();

  showPopover('open-panel');
  shownLayers.mockClear();
  act(() => void toast('Clock stopped'));

  const liftedMessage = await screen.findByText('Clock stopped');
  expect(shownLayers).toHaveBeenCalledTimes(1);
  expect(shownLayers.mock.contexts[0]).toContainElement(liftedMessage);
});
