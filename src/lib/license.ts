export const LICENSE_STORAGE_KEY = 'maloxie:license:v1';
export const LICENSE_RECHECK_INTERVAL_MS = 24 * 60 * 60 * 1000;
export const LICENSE_OFFLINE_GRACE_MS = 7 * 24 * 60 * 60 * 1000;
const VERIFY_ENDPOINT = '/api/verify-license';
const VERIFY_TIMEOUT_MS = 12_000;

export interface StoredLicense {
  licenseKey: string;
  planName: string;
  isSubscription: boolean;
  lastVerifiedAt: number;
}

export type LicenseVerifyResult =
  | {
      status: 'valid';
      planName: string;
      isSubscription: boolean;
      email: string | null;
    }
  | {
      status: 'invalid';
      reason: string;
    }
  | {
      status: 'unreachable';
      reason: string;
    };

export function loadStoredLicense(): StoredLicense | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(LICENSE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredLicense>;
    if (
      !parsed ||
      typeof parsed.licenseKey !== 'string' ||
      !parsed.licenseKey.trim() ||
      typeof parsed.planName !== 'string' ||
      !parsed.planName.trim() ||
      typeof parsed.isSubscription !== 'boolean' ||
      typeof parsed.lastVerifiedAt !== 'number' ||
      !Number.isFinite(parsed.lastVerifiedAt)
    ) {
      return null;
    }
    return {
      licenseKey: parsed.licenseKey.trim(),
      planName: parsed.planName.trim(),
      isSubscription: parsed.isSubscription,
      lastVerifiedAt: parsed.lastVerifiedAt,
    };
  } catch {
    return null;
  }
}

export function saveStoredLicense(license: StoredLicense): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LICENSE_STORAGE_KEY, JSON.stringify(license));
  } catch {
    // Ignore storage quota / privacy errors
  }
}

export function clearStoredLicense(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(LICENSE_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function isWithinOfflineGrace(license: StoredLicense, now = Date.now()): boolean {
  const age = now - license.lastVerifiedAt;
  return age >= 0 && age <= LICENSE_OFFLINE_GRACE_MS;
}

export async function verifyLicenseWithServer(
  licenseKey: string,
  isActivation: boolean,
): Promise<LicenseVerifyResult> {
  const trimmed = licenseKey.trim();
  if (!trimmed) {
    return {
      status: 'invalid',
      reason: 'Please enter the license key from your Gumroad receipt email.',
    };
  }

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return {
      status: 'unreachable',
      reason: 'You appear to be offline. Connect to the internet to verify your license.',
    };
  }

  const controller = new AbortController();
  const timeoutId = globalThis.setTimeout(() => controller.abort(), VERIFY_TIMEOUT_MS);

  try {
    const response = await fetch(VERIFY_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({ licenseKey: trimmed, isActivation }),
      signal: controller.signal,
    });

    if (response.status >= 500 || response.status === 429) {
      let reason = 'Could not reach the license server right now. Please try again shortly.';
      try {
        const body = (await response.json()) as { reason?: unknown };
        if (typeof body?.reason === 'string' && body.reason.trim()) {
          reason = body.reason.trim();
        }
      } catch {
        // Keep default message
      }
      return { status: 'unreachable', reason };
    }

    type VerifyApiResponse = {
      valid?: unknown;
      planName?: unknown;
      isSubscription?: unknown;
      email?: unknown;
      reason?: unknown;
    } | null;

    let data: VerifyApiResponse;
    try {
      data = (await response.json()) as VerifyApiResponse;
    } catch {
      return {
        status: 'unreachable',
        reason: 'Received an unexpected response while verifying your license.',
      };
    }

    if (response.ok && data?.valid === true && typeof data.planName === 'string') {
      return {
        status: 'valid',
        planName: data.planName,
        isSubscription: data.isSubscription === true,
        email: typeof data.email === 'string' ? data.email : null,
      };
    }

    const reason =
      typeof data?.reason === 'string' && data.reason.trim()
        ? data.reason.trim()
        : 'This license key could not be verified. Please check your Gumroad receipt email.';

    return { status: 'invalid', reason };
  } catch {
    return {
      status: 'unreachable',
      reason: 'Could not reach the license server. Please check your internet connection.',
    };
  } finally {
    globalThis.clearTimeout(timeoutId);
  }
}
