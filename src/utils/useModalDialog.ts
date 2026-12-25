import { useEffect, useRef, type RefObject } from 'react';

export function closeDialogSafe(
  dialog: HTMLDialogElement | null,
  returnValue?: string,
  fallbackOnClose?: () => void
): void {
  if (!dialog) {
    fallbackOnClose?.();
    return;
  }
  if (typeof dialog.close === 'function') {
    if (dialog.open) {
      dialog.close(returnValue);
    }
  } else {
    dialog.removeAttribute('open');
    fallbackOnClose?.();
  }
}

interface UseModalDialogOptions {
  dialogRef: RefObject<HTMLDialogElement | null>;
  open: boolean;
  onClose: () => void;
  allowLightDismiss: boolean;
}

/**
 * Synchronize a native <dialog> element with React state and provide a
 * Safari / pre-Chrome-134 pointer fallback for closedby="any" light dismiss.
 * Lazy-only: do not import into Entry JS.
 */
export function useModalDialog({
  dialogRef,
  open,
  onClose,
  allowLightDismiss,
}: UseModalDialogOptions): void {
  const pressedOutsideRef = useRef(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open) {
      if (!dialog.open) {
        dialog.returnValue = '';
        if (typeof dialog.showModal === 'function') {
          dialog.showModal();
        } else {
          dialog.setAttribute('open', '');
        }
      }
    } else if (dialog.open) {
      closeDialogSafe(dialog);
    }
  }, [dialogRef, open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || !open) return;
    if (typeof HTMLDialogElement !== 'undefined' && 'closedBy' in HTMLDialogElement.prototype) {
      return;
    }

    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };

    const onPointerDown = (e: PointerEvent) => {
      pressedOutsideRef.current = allowLightDismiss && isOutside(e);
    };
    const onPointerUp = (e: PointerEvent) => {
      if (pressedOutsideRef.current && allowLightDismiss && isOutside(e)) {
        closeDialogSafe(dialog, 'backdrop', onClose);
      }
      pressedOutsideRef.current = false;
    };

    dialog.addEventListener('pointerdown', onPointerDown);
    dialog.addEventListener('pointerup', onPointerUp);
    return () => {
      dialog.removeEventListener('pointerdown', onPointerDown);
      dialog.removeEventListener('pointerup', onPointerUp);
    };
  }, [dialogRef, open, allowLightDismiss, onClose]);
}
