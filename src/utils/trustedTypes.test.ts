import { describe, expect, it, vi } from 'vitest';
import {
  TURNSTILE_SCRIPT_URL,
  toTrustedJsonLdScript,
  toTrustedTurnstileScriptUrl,
} from './trustedTypes';

describe('toTrustedJsonLdScript', () => {
  it('accepts valid JSON-LD strings', () => {
    const payload = JSON.stringify({ '@context': 'https://schema.org', '@type': 'WebSite' });
    expect(toTrustedJsonLdScript(payload)).toBe(payload);
  });

  it('rejects malformed or executable strings that are not valid JSON', () => {
    expect(() => toTrustedJsonLdScript('alert(1)')).toThrow();
    expect(() => toTrustedJsonLdScript('</script><script>alert(1)</script>')).toThrow();
  });
});

describe('toTrustedTurnstileScriptUrl', () => {
  it('accepts only the exact Cloudflare Turnstile explicit script URL', () => {
    expect(toTrustedTurnstileScriptUrl(TURNSTILE_SCRIPT_URL)).toBe(TURNSTILE_SCRIPT_URL);
  });

  it('rejects disallowed or modified URLs', () => {
    expect(() => toTrustedTurnstileScriptUrl('https://evil.example/api.js')).toThrow(TypeError);
    expect(() =>
      toTrustedTurnstileScriptUrl('https://challenges.cloudflare.com/turnstile/v0/api.js')
    ).toThrow(TypeError);
  });

  it('delegates to trustedTypes app-turnstile policy when available', async () => {
    const orig = (globalThis as { trustedTypes?: unknown }).trustedTypes;
    const called: Array<{ name: string; input: string }> = [];
    (globalThis as { trustedTypes?: unknown }).trustedTypes = {
      createPolicy: (
        name: string,
        opts: { createScriptURL?: (input: string) => string }
      ) => ({
        createScriptURL: (input: string) => {
          const checked = opts.createScriptURL ? opts.createScriptURL(input) : input;
          called.push({ name, input: checked });
          return { branded: checked };
        },
      }),
    };
    try {
      vi.resetModules();
      const fresh = await import('./trustedTypes');
      const result = fresh.toTrustedTurnstileScriptUrl(fresh.TURNSTILE_SCRIPT_URL);
      expect(result).toEqual({ branded: fresh.TURNSTILE_SCRIPT_URL });
      expect(called).toEqual([{ name: 'app-turnstile', input: fresh.TURNSTILE_SCRIPT_URL }]);
    } finally {
      (globalThis as { trustedTypes?: unknown }).trustedTypes = orig;
      vi.resetModules();
    }
  });
});
