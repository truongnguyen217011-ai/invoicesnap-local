export const APP_NAME = 'InvoiceSnap Local';
export const APP_VERSION = '1.0.0';

export const GUMROAD_VERIFY_ENDPOINT = 'https://api.gumroad.com/v2/licenses/verify';

export const GUMROAD_PRODUCT_ID: string =
  import.meta.env.VITE_GUMROAD_PRODUCT_ID || '5E5DfHtb4fUzek6O4bl3sQ==';

/**
 * Dynamically reads VITE_GUMROAD_PRODUCT_ID so runtime test stubs (`vi.stubEnv`)
 * and environment overrides are respected without reloading modules.
 */
export function getGumroadProductId(): string {
  return import.meta.env.VITE_GUMROAD_PRODUCT_ID || '5E5DfHtb4fUzek6O4bl3sQ==';
}

export const GUMROAD_CHECKOUT_URL: string =
  import.meta.env.VITE_GUMROAD_CHECKOUT_URL ||
  'https://truongster65.gumroad.com/l/invoicesnap-pro/SNAP5';

export const PRO_PRICE_LABEL = '$9';
export const EARLY_BIRD_PRICE_LABEL = '$5';
export const EARLY_BIRD_CODE = 'SNAP5';

export const FREE_MAX_CLIENTS = 3;
export const FREE_MAX_INVOICES = 3;
