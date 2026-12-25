import { useEffect, useRef, useState } from 'react';

function legacyCopyText(text: string): boolean {
  const previousFocus =
    document.activeElement instanceof HTMLElement ? document.activeElement : null;
  const field = Object.assign(document.createElement('textarea'), { value: text });
  field.setAttribute('readonly', '');
  field.style.cssText = 'position:fixed;inset-block-start:0;opacity:0';
  document.body.append(field);
  field.select();
  try {
    return document.execCommand('copy');
  } catch {
    return false;
  } finally {
    field.remove();
    previousFocus?.focus({ preventScroll: true });
  }
}

/**
 * Copy text via Async Clipboard API with hidden-textarea fallback that restores focus.
 * Lazy-only: do not import into Entry JS.
 */
export async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return legacyCopyText(text);
  }
}

interface UseClipboardCopyOptions {
  resetMs?: number;
  successMessage?: string;
  failureMessage?: string;
}

/**
 * Manage copy feedback state, live-region duplicate suppression, and timeout cleanup.
 * Lazy-only: do not import into Entry JS.
 */
export function useClipboardCopy({ resetMs = 2000 }: UseClipboardCopyOptions = {}) {
  const [status, setStatus] = useState<'idle' | 'copied' | 'failed'>('idle');
  const [liveMessage, setLiveMessage] = useState('');
  const timerRef = useRef<number | null>(null);
  const lastAnnouncementRef = useRef('');

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const copy = async (
    text: string,
    messages?: { success: string; failure: string }
  ): Promise<boolean> => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    const ok = await copyTextToClipboard(text);
    setStatus(ok ? 'copied' : 'failed');
    if (messages) {
      let msg = ok ? messages.success : messages.failure;
      if (msg === lastAnnouncementRef.current) {
        msg += '\u00A0';
      }
      lastAnnouncementRef.current = msg;
      setLiveMessage(msg);
    }
    timerRef.current = window.setTimeout(() => {
      setStatus('idle');
      setLiveMessage('');
    }, resetMs);
    return ok;
  };

  return { status, liveMessage, copy };
}
