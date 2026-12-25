export function isPopoverOpen(el: HTMLElement | null): boolean {
  if (!el) return false;
  try {
    return el.matches(':popover-open') || el.classList.contains(':popover-open');
  } catch {
    return el.classList.contains(':popover-open');
  }
}

export function showPopoverSafe(el: HTMLElement | null, source?: HTMLElement | null): void {
  if (!el) return;
  const popEl = el as HTMLElement & {
    showPopover?: (options?: { source?: HTMLElement }) => void;
  };
  if (!popEl.showPopover) return;
  try {
    if (source) {
      popEl.showPopover({ source });
    } else {
      popEl.showPopover();
    }
  } catch {
    try {
      popEl.showPopover();
    } catch {
      // Ignore if already open or unsupported
    }
  }
}

export function hidePopoverSafe(el: HTMLElement | null): void {
  if (!el) return;
  const popEl = el as HTMLElement & { hidePopover?: () => void };
  if (!popEl.hidePopover) return;
  try {
    popEl.hidePopover();
  } catch {
    // Ignore if not open
  }
}

export function positionPopoverFallback(
  popoverEl: HTMLElement,
  triggerEl: HTMLElement,
  alignEnd = false
): void {
  if (typeof CSS !== 'undefined' && CSS.supports?.('position-area', 'block-end')) {
    return;
  }
  const triggerRect = triggerEl.getBoundingClientRect();
  const popRect = popoverEl.getBoundingClientRect();
  const margin = 8;
  let top = triggerRect.bottom + margin;
  if (top + popRect.height > window.innerHeight - margin) {
    top = Math.max(margin, triggerRect.top - popRect.height - margin);
  }
  const rawLeft = alignEnd ? triggerRect.right - popRect.width : triggerRect.left;
  const left = Math.max(
    margin,
    Math.min(rawLeft, window.innerWidth - popRect.width - margin)
  );
  popoverEl.style.top = `${top}px`;
  popoverEl.style.left = `${left}px`;
}
