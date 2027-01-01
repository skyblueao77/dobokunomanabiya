export const TURNSTILE_SCRIPT_URL =
  'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

interface TrustedTypesPolicyLike {
  createScript?(input: string): unknown;
  createScriptURL?(input: string): unknown;
}

interface TrustedTypesFactoryLike {
  createPolicy(
    policyName: string,
    policyOptions: {
      createScript?: (input: string) => string;
      createScriptURL?: (input: string) => string;
    }
  ): TrustedTypesPolicyLike;
}

let jsonLdPolicy: TrustedTypesPolicyLike | null | undefined;
let turnstilePolicy: TrustedTypesPolicyLike | null | undefined;

function getJsonLdPolicy(): TrustedTypesPolicyLike | null {
  if (jsonLdPolicy !== undefined) {
    return jsonLdPolicy;
  }

  const tt = (globalThis as { trustedTypes?: TrustedTypesFactoryLike }).trustedTypes;
  if (!tt || typeof tt.createPolicy !== 'function') {
    jsonLdPolicy = null;
    return null;
  }

  try {
    jsonLdPolicy = tt.createPolicy('app-jsonld', {
      createScript(input: string): string {
        JSON.parse(input);
        return input;
      },
    });
  } catch {
    jsonLdPolicy = null;
  }

  return jsonLdPolicy;
}

function getTurnstilePolicy(): TrustedTypesPolicyLike | null {
  if (turnstilePolicy !== undefined) {
    return turnstilePolicy;
  }

  const tt = (globalThis as { trustedTypes?: TrustedTypesFactoryLike }).trustedTypes;
  if (!tt || typeof tt.createPolicy !== 'function') {
    turnstilePolicy = null;
    return null;
  }

  try {
    turnstilePolicy = tt.createPolicy('app-turnstile', {
      createScriptURL(input: string): string {
        if (input !== TURNSTILE_SCRIPT_URL) {
          throw new TypeError('Disallowed Turnstile script URL');
        }
        return input;
      },
    });
  } catch {
    turnstilePolicy = null;
  }

  return turnstilePolicy;
}

/**
 * JSON-LD 文字列を検証し、Trusted Types 対応環境では TrustedScript を返す。
 */
export function toTrustedJsonLdScript(jsonString: string): string {
  JSON.parse(jsonString);
  const policy = getJsonLdPolicy();
  if (!policy || !policy.createScript) {
    return jsonString;
  }
  return policy.createScript(jsonString) as string;
}

/**
 * Cloudflare Turnstile スクリプト URL を厳密に検証し、Trusted Types 対応環境では TrustedScriptURL を返す。
 */
export function toTrustedTurnstileScriptUrl(url: string): string {
  if (url !== TURNSTILE_SCRIPT_URL) {
    throw new TypeError('Disallowed Turnstile script URL');
  }
  const policy = getTurnstilePolicy();
  if (!policy || !policy.createScriptURL) {
    return url;
  }
  return policy.createScriptURL(url) as string;
}
