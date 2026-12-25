import { describe, expect, it, vi } from 'vitest';
import {
  attemptChunkRecoveryReload,
  initChunkErrorRecovery,
  isChunkLoadError,
  refreshAppAndClearCaches,
} from './pwaUpdater';

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.get(key) ?? null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, value);
    },
  };
}

describe('pwaUpdater', () => {
  it('detects dynamic import and chunk loading errors', () => {
    expect(isChunkLoadError(new Error('Failed to fetch dynamically imported module: /assets/x.js'))).toBe(true);
    expect(isChunkLoadError(new TypeError('Importing a module script failed.'))).toBe(true);
    expect(isChunkLoadError(new TypeError('Load failed'))).toBe(true);
    expect(isChunkLoadError(new Error("'text/html' is not a valid JavaScript MIME type."))).toBe(true);
    expect(isChunkLoadError(new Error('Unable to preload CSS for /assets/MathText.css'))).toBe(true);
    expect(isChunkLoadError({ name: 'ChunkLoadError', message: 'Loading chunk 12 failed' })).toBe(true);
    expect(isChunkLoadError(new Error('Regular runtime error'))).toBe(false);
    expect(isChunkLoadError(new Error('Load failed'))).toBe(false);
    expect(isChunkLoadError(null)).toBe(false);
  });

  it('prevents infinite reload loops within the 30s cooldown window', () => {
    const storage = createMemoryStorage();
    const reload = vi.fn();

    expect(attemptChunkRecoveryReload(storage, 100_000, reload)).toBe(true);
    expect(reload).toHaveBeenCalledTimes(1);

    // 10秒後はクールダウン中なので再リロードしない
    expect(attemptChunkRecoveryReload(storage, 110_000, reload)).toBe(false);
    expect(reload).toHaveBeenCalledTimes(1);

    // 31秒後は再試行できる
    expect(attemptChunkRecoveryReload(storage, 131_000, reload)).toBe(true);
    expect(reload).toHaveBeenCalledTimes(2);
  });

  it('skips reload and does not consume cooldown when offline', () => {
    const storage = createMemoryStorage();
    const reload = vi.fn();

    expect(attemptChunkRecoveryReload(storage, 100_000, reload, false)).toBe(false);
    expect(reload).not.toHaveBeenCalled();
    expect(storage.getItem('dobokunomanabiya-chunk-reload-ts')).toBeNull();

    // オンライン復帰直後はクールダウンに阻害されずリロードできる
    expect(attemptChunkRecoveryReload(storage, 101_000, reload, true)).toBe(true);
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('calls preventDefault on vite:preloadError only when reload occurs so cooldown rejections propagate', () => {
    const target = new EventTarget();
    const sessionStorage = createMemoryStorage();
    const reload = vi.fn();
    const originalWindow = globalThis.window;

    Object.defineProperty(globalThis, 'window', {
      configurable: true,
      value: {
        addEventListener: target.addEventListener.bind(target),
        removeEventListener: target.removeEventListener.bind(target),
        sessionStorage,
        location: { reload },
      },
    });

    const cleanup = initChunkErrorRecovery();
    try {
      const firstEvent = new Event('vite:preloadError', { cancelable: true });
      target.dispatchEvent(firstEvent);
      expect(reload).toHaveBeenCalledTimes(1);
      expect(firstEvent.defaultPrevented).toBe(true);

      const secondEvent = new Event('vite:preloadError', { cancelable: true });
      target.dispatchEvent(secondEvent);
      expect(reload).toHaveBeenCalledTimes(1);
      expect(secondEvent.defaultPrevented).toBe(false);
    } finally {
      cleanup();
      if (originalWindow === undefined) {
        delete (globalThis as { window?: Window }).window;
      } else {
        Object.defineProperty(globalThis, 'window', {
          configurable: true,
          value: originalWindow,
        });
      }
    }
  });

  it('does not delete caches or reload when offline', async () => {
    const reload = vi.fn();
    const result = await refreshAppAndClearCaches({ isOnline: false, reload });
    expect(result).toEqual({ status: 'offline' });
    expect(reload).not.toHaveBeenCalled();
  });

  it('clears Cache Storage and reloads when online', async () => {
    const reload = vi.fn();
    const deleted: string[] = [];
    const originalCaches = globalThis.caches;
    Object.defineProperty(globalThis, 'caches', {
      configurable: true,
      value: {
        keys: vi.fn(async () => ['workbox-precache-v2', 'html-pages-cache']),
        delete: vi.fn(async (key: string) => {
          deleted.push(key);
          return true;
        }),
      },
    });

    try {
      const result = await refreshAppAndClearCaches({ isOnline: true, reload });
      expect(result).toEqual({ status: 'reloading' });
      expect(deleted).toEqual(['workbox-precache-v2', 'html-pages-cache']);
      expect(reload).toHaveBeenCalledTimes(1);
    } finally {
      if (originalCaches === undefined) {
        delete (globalThis as { caches?: CacheStorage }).caches;
      } else {
        Object.defineProperty(globalThis, 'caches', {
          configurable: true,
          value: originalCaches,
        });
      }
    }
  });
});
