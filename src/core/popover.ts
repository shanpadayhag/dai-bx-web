const showPopover = (popoverId: string) => {
  const popoverElement = document.getElementById(popoverId);
  if (popoverElement === null || typeof popoverElement.showPopover !== 'function') return;
  if (!popoverElement.matches(':popover-open')) popoverElement.showPopover();
};

const hidePopover = (popoverId: string) => {
  const popoverElement = document.getElementById(popoverId);
  if (popoverElement === null || typeof popoverElement.hidePopover !== 'function') return;
  try {
    popoverElement.hidePopover();
  } catch {
    return;
  }
};

const OPEN_PANEL_SELECTOR = '[role="dialog"][popover], [role="menu"][popover]';

const isPanelOpen = () =>
  [...document.querySelectorAll(OPEN_PANEL_SELECTOR)].some((panelElement) =>
    panelElement.matches(':popover-open'),
  );

export { isPanelOpen, showPopover };
export default hidePopover;
