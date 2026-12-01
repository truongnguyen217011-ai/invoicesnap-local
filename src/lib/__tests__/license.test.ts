import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  canAccessProAction,
  clearStoredLicense,
  loadStoredLicense,
  verifyGumroadLicenseKey,
} from '../license';

describe('InvoiceSnap Local — Gumroad License Verification', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('rejects empty license keys without making network calls', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const result = await verifyGumroadLicenseKey('   ');
    expect(result.ok).toBe(false);
    expect(result.errorCode).toBe('empty_key');
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('rejects verification when VITE_GUMROAD_PRODUCT_ID is still the placeholder value', async () => {
    vi.stubEnv('VITE_GUMROAD_PRODUCT_ID', 'YOUR_GUMROAD_PRODUCT_ID');
    const fetchSpy = vi.spyOn(globalThis, 'fetch');

    const result = await verifyGumroadLicenseKey('SNAP-1234-EFGH-5678');
    expect(result.ok).toBe(false);
    expect(result.errorCode).toBe('unconfigured_product');
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('activates and persists Pro license when Gumroad returns success=true and purchase is clean', async () => {
    vi.stubEnv('VITE_GUMROAD_PRODUCT_ID', 'prod_invoicesnap_123');
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          success: true,
          purchase: {
            email: 'freelancer@example.com',
            refunded: false,
            chargebacked: false,
            disputed: false,
          },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    );

    const result = await verifyGumroadLicenseKey('SNAP-BBBB-CCCC-9999');
    expect(result.ok).toBe(true);
    expect(result.license?.status).toBe('pro');
    expect(result.license?.email).toBe('freelancer@example.com');
    expect(result.license?.licenseKeyMasked).toBe('SNAP••••9999');

    expect(fetchSpy).toHaveBeenCalledWith(
      'https://api.gumroad.com/v2/licenses/verify',
      expect.objectContaining({
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: 'product_id=prod_invoicesnap_123&license_key=SNAP-BBBB-CCCC-9999&increment_uses_count=true',
      })
    );

    const loaded = loadStoredLicense();
    expect(loaded?.status).toBe('pro');
    expect(loaded?.email).toBe('freelancer@example.com');

    clearStoredLicense();
    expect(loadStoredLicense()).toBeNull();
  });

  it('strictly rejects refunded, chargebacked, and disputed licenses', async () => {
    vi.stubEnv('VITE_GUMROAD_PRODUCT_ID', 'prod_invoicesnap_123');

    for (const flag of ['refunded', 'chargebacked', 'disputed'] as const) {
      vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            success: true,
            purchase: { email: `${flag}@example.com`, [flag]: true },
          }),
          { status: 200 }
        )
      );
      const res = await verifyGumroadLicenseKey(`BAD-${flag.toUpperCase()}-KEY`);
      expect(res.ok).toBe(false);
      expect(res.errorCode).toBe('refunded_or_disputed');
      expect(loadStoredLicense()).toBeNull();
    }
  });

  it('rejects unrecognized keys with HTTP 404 / success=false and strict boolean check', async () => {
    vi.stubEnv('VITE_GUMROAD_PRODUCT_ID', 'prod_invoicesnap_123');

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({ success: false, message: 'That license does not exist.' }),
        { status: 404 }
      )
    );
    const bad = await verifyGumroadLicenseKey('INVALID-KEY-0000');
    expect(bad.ok).toBe(false);
    expect(bad.errorCode).toBe('invalid_key');

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({ success: 'true', purchase: { email: 'spoof@example.com' } }),
        { status: 200 }
      )
    );
    const spoof = await verifyGumroadLicenseKey('SPOOF-KEY-1234');
    expect(spoof.ok).toBe(false);
    expect(spoof.errorCode).toBe('invalid_key');
    expect(loadStoredLicense()).toBeNull();
  });

  it('handles offline/network failures gracefully and gates Pro actions accurately', async () => {
    vi.stubEnv('VITE_GUMROAD_PRODUCT_ID', 'prod_invoicesnap_123');
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Failed to fetch'));

    const res = await verifyGumroadLicenseKey('OFFLINE-KEY-1234');
    expect(res.ok).toBe(false);
    expect(res.errorCode).toBe('network_or_cors');

    expect(canAccessProAction(false, false)).toBe(false);
    expect(canAccessProAction(true, false)).toBe(true);
    expect(canAccessProAction(false, true)).toBe(true);
  });
});
