import { sanitizeAccentColor, sanitizeLogoDataUrl } from './htmlGenerator';
import { ClientRecord, InvoiceRecord, SenderProfile } from './types';

const SENDER_KEY = 'invoicesnap_local_sender_v1';
const CLIENTS_KEY = 'invoicesnap_local_clients_v1';
const INVOICES_KEY = 'invoicesnap_local_invoices_v1';

export const DEFAULT_SENDER: SenderProfile = {
  businessName: 'Alex Rivera Design & Engineering',
  email: 'billing@alexrivera.studio',
  phone: '+1 (415) 555-0194',
  address: '548 Market St, Suite 420\nSan Francisco, CA 94104',
  taxId: 'EIN 84-3920144',
  paymentInstructions:
    'ACH / Wire: Mercury Bank · Routing 021000021 · Acct 99401283\nWise / PayPal: billing@alexrivera.studio',
  accentColor: '#4f46e5',
  hideWatermark: true,
};

export function loadSenderProfile(): SenderProfile {
  try {
    const raw = localStorage.getItem(SENDER_KEY);
    if (!raw) return DEFAULT_SENDER;
    const parsed = JSON.parse(raw) as Partial<SenderProfile>;
    return {
      ...DEFAULT_SENDER,
      ...parsed,
      accentColor: sanitizeAccentColor(parsed.accentColor || DEFAULT_SENDER.accentColor),
      logoDataUrl: sanitizeLogoDataUrl(parsed.logoDataUrl) || undefined,
    };
  } catch {
    return DEFAULT_SENDER;
  }
}

export function saveSenderProfile(sender: SenderProfile): void {
  try {
    localStorage.setItem(SENDER_KEY, JSON.stringify(sender));
  } catch {
    // ignore storage quota errors
  }
}

export function loadClients(): ClientRecord[] {
  try {
    const raw = localStorage.getItem(CLIENTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ClientRecord[]) : [];
  } catch {
    return [];
  }
}

export function saveClients(clients: ClientRecord[]): void {
  try {
    localStorage.setItem(CLIENTS_KEY, JSON.stringify(clients));
  } catch {
    // ignore storage quota errors
  }
}

export function loadInvoices(): InvoiceRecord[] {
  try {
    const raw = localStorage.getItem(INVOICES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as InvoiceRecord[]) : [];
  } catch {
    return [];
  }
}

export function saveInvoices(invoices: InvoiceRecord[]): void {
  try {
    localStorage.setItem(INVOICES_KEY, JSON.stringify(invoices));
  } catch {
    // ignore storage quota errors
  }
}
