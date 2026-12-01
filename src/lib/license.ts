import { getGumroadProductId, GUMROAD_VERIFY_ENDPOINT } from '../config';

const STORAGE_KEY = 'invoicesnap_local_pro_license_v1';
const DEV_PREVIEW_KEY = 'invoicesnap_local_dev_pro_preview';

export interface StoredLicense {
  status: 'pro';
  licenseKeyMasked: string;
  email?: string;
  verifiedAt: string;
  source: 'gumroad' | 'dev-preview';
}

export interface VerifyLicenseOutcome {
  ok: boolean;
  license?: StoredLicense;
  errorCode?:
    | 'empty_key'
    | 'unconfigured_product'
    | 'invalid_key'
    | 'refunded_or_disputed'
    | 'network_or_cors'
    | 'unknown';
  message: string;
}

function maskLicenseKey(key: string): string {
  const clean = key.trim();
  if (clean.length <= 8) return '****';
  return `${clean.slice(0, 4)}••••${clean.slice(-4)}`;
}

/**
 * Load persisted license state from localStorage.
 * Dev-preview licenses are strictly ignored in production builds (`!import.meta.env.DEV`).
 */
export function loadStoredLicense(): StoredLicense | null {
  try {
    if (import.meta.env.DEV && localStorage.getItem(DEV_PREVIEW_KEY) === 'true') {
      return {
        status: 'pro',
        licenseKeyMasked: 'DEV-PREVIEW',
        email: 'dev@localhost',
        verifiedAt: new Date().toISOString(),
        source: 'dev-preview',
      };
    }

    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredLicense>;
    if (parsed.status !== 'pro') return null;

    if (parsed.source === 'dev-preview' && !import.meta.env.DEV) {
      return null;
    }

    return {
      status: 'pro',
      licenseKeyMasked: parsed.licenseKeyMasked || 'PRO-KEY',
      email: parsed.email,
      verifiedAt: parsed.verifiedAt || new Date().toISOString(),
      source: parsed.source === 'dev-preview' ? 'dev-preview' : 'gumroad',
    };
  } catch {
    return null;
  }
}

export function clearStoredLicense(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
    if (import.meta.env.DEV) {
      localStorage.removeItem(DEV_PREVIEW_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

/**
 * Dev-only helper to toggle Pro preview locally without hitting Gumroad.
 * Stripped/disabled in production builds.
 */
export function setDevProPreview(enabled: boolean): StoredLicense | null {
  if (!import.meta.env.DEV) {
    return loadStoredLicense();
  }
  try {
    if (enabled) {
      localStorage.setItem(DEV_PREVIEW_KEY, 'true');
    } else {
      localStorage.removeItem(DEV_PREVIEW_KEY);
    }
  } catch {
    // ignore storage errors
  }
  return loadStoredLicense();
}

/**
 * Verify a Gumroad license key directly against https://api.gumroad.com/v2/licenses/verify.
 * Only sends product_id and license_key to Gumroad — zero invoice or client data ever leaves the browser.
 */
export async function verifyGumroadLicenseKey(
  rawLicenseKey: string
): Promise<VerifyLicenseOutcome> {
  const licenseKey = rawLicenseKey.trim();
  if (!licenseKey) {
    return {
      ok: false,
      errorCode: 'empty_key',
      message: 'Please enter your Gumroad license key.',
    };
  }

  const productId = getGumroadProductId();
  if (!productId || productId === 'YOUR_GUMROAD_PRODUCT_ID') {
    return {
      ok: false,
      errorCode: 'unconfigured_product',
      message:
        'Gumroad Product ID is not configured yet. Set VITE_GUMROAD_PRODUCT_ID in .env (or src/config.ts) to activate live verification.',
    };
  }

  try {
    const body = new URLSearchParams({
      product_id: productId,
      license_key: licenseKey,
      increment_uses_count: 'true',
    });

    const response = await fetch(GUMROAD_VERIFY_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: body.toString(),
    });

    const data = (await response.json().catch(() => null)) as {
      success?: boolean;
      message?: string;
      purchase?: {
        email?: string;
        refunded?: boolean;
        chargebacked?: boolean;
        disputed?: boolean;
      };
    } | null;

    if (!response.ok || data?.success !== true) {
      return {
        ok: false,
        errorCode: 'invalid_key',
        message:
          data?.message ||
          'License key was not recognized by Gumroad. Double-check the key from your purchase email.',
      };
    }

    if (
      data.purchase?.refunded === true ||
      data.purchase?.chargebacked === true ||
      data.purchase?.disputed === true
    ) {
      return {
        ok: false,
        errorCode: 'refunded_or_disputed',
        message:
          'This license key has been refunded, chargebacked, or disputed and is no longer active.',
      };
    }

    const stored: StoredLicense = {
      status: 'pro',
      licenseKeyMasked: maskLicenseKey(licenseKey),
      email: data.purchase?.email,
      verifiedAt: new Date().toISOString(),
      source: 'gumroad',
    };

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(stored));
    } catch {
      // still return active license in memory
    }

    return {
      ok: true,
      license: stored,
      message:
        'Pro license activated! All 3 executive templates, custom logo, unlimited ledger & CSV/JSON exports are now unlocked.',
    };
  } catch {
    return {
      ok: false,
      errorCode: 'network_or_cors',
      message:
        'Could not reach Gumroad verification server (offline, firewall, or ad-blocker). Connect once to activate your license.',
    };
  }
}

/**
 * Determines if a Pro-only action is allowed (either active Pro license or explicit Demo Preview mode).
 */
export function canAccessProAction(isPro: boolean, isDemoPreview = false): boolean {
  return isPro || isDemoPreview;
}
