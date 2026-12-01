import { calculateInvoiceTotals, getEffectiveStatus } from './calculator';
import { sanitizeAccentColor, sanitizeLogoDataUrl } from './htmlGenerator';
import {
  ClientRecord,
  CurrencyCode,
  InvoiceRecord,
  LedgerBackupPayload,
  SenderProfile,
  TemplateId,
} from './types';

const VALID_CURRENCIES = new Set<CurrencyCode>(['USD', 'EUR', 'GBP', 'VND', 'CAD', 'AUD']);
const VALID_TEMPLATES = new Set<TemplateId>(['swiss', 'indigo', 'classic']);

/**
 * Escapes CSV cells safely AND neutralizes spreadsheet formula injection (=, +, -, @, tab, CR).
 */
export function escapeCsvCell(raw: string | number | undefined): string {
  const str = String(raw ?? '');
  const formulaSafe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  if (/[",\n\r]/.test(formulaSafe)) {
    return `"${formulaSafe.replace(/"/g, '""')}"`;
  }
  return formulaSafe;
}

/**
 * Generates a tax-ready CSV ledger covering all invoices with subtotal, discount, tax, total,
 * currency, effective status (Paid / Unpaid / Overdue), and dates.
 */
export function generateTaxReadyCsv(invoices: InvoiceRecord[], todayIso?: string): string {
  const headers = [
    'Invoice Number',
    'Issue Date',
    'Due Date',
    'Status',
    'Paid Date',
    'Client Name',
    'Client Company',
    'Client Email',
    'Currency',
    'Subtotal',
    'Discount',
    'Tax Rate (%)',
    'Tax Amount',
    'Total Amount',
    'Notes',
  ];

  const rows = invoices.map((inv) => {
    const totals = calculateInvoiceTotals(
      inv.items,
      inv.discountType,
      inv.discountValue,
      inv.taxRate,
      inv.currency
    );
    const status = getEffectiveStatus(inv, todayIso);
    return [
      inv.invoiceNumber,
      inv.issueDate,
      inv.dueDate,
      status.toUpperCase(),
      inv.paidAt || '',
      inv.clientName,
      inv.clientCompany,
      inv.clientEmail,
      inv.currency,
      totals.subtotal,
      totals.discountAmount,
      inv.taxRate,
      totals.taxAmount,
      totals.total,
      inv.notes.replace(/\r?\n/g, ' '),
    ]
      .map((cell) => escapeCsvCell(cell))
      .join(',');
  });

  return [headers.map((h) => escapeCsvCell(h)).join(','), ...rows].join('\r\n');
}

/**
 * Serializes sender profile, clients, and invoice history into a clean JSON backup payload.
 */
export function serializeLedgerBackup(
  sender: SenderProfile,
  clients: ClientRecord[],
  invoices: InvoiceRecord[]
): string {
  const payload: LedgerBackupPayload = {
    app: 'InvoiceSnap Local',
    version: 1,
    exportedAt: new Date().toISOString(),
    sender: {
      ...sender,
      accentColor: sanitizeAccentColor(sender.accentColor),
      logoDataUrl: sanitizeLogoDataUrl(sender.logoDataUrl) || undefined,
    },
    clients,
    invoices,
  };
  return JSON.stringify(payload, null, 2);
}

export interface RestoreBackupResult {
  ok: boolean;
  data?: {
    sender: SenderProfile;
    clients: ClientRecord[];
    invoices: InvoiceRecord[];
  };
  error?: string;
}

/**
 * Strictly validates and sanitizes a JSON backup file before restoring it into local state.
 */
export function parseLedgerBackup(jsonText: string): RestoreBackupResult {
  try {
    const raw: unknown = JSON.parse(jsonText);
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      return { ok: false, error: 'Backup file is not a valid JSON object.' };
    }
    const obj = raw as Record<string, unknown>;
    if (obj.app !== 'InvoiceSnap Local') {
      return {
        ok: false,
        error: 'Unrecognized backup file. Expected an InvoiceSnap Local JSON backup.',
      };
    }
    if (!Array.isArray(obj.invoices) || !Array.isArray(obj.clients)) {
      return { ok: false, error: 'Backup file is missing invoices or clients arrays.' };
    }

    const rawSender = (obj.sender && typeof obj.sender === 'object' ? obj.sender : {}) as Partial<SenderProfile>;
    const sender: SenderProfile = {
      businessName: String(rawSender.businessName || ''),
      email: String(rawSender.email || ''),
      phone: String(rawSender.phone || ''),
      address: String(rawSender.address || ''),
      taxId: String(rawSender.taxId || ''),
      paymentInstructions: String(rawSender.paymentInstructions || ''),
      accentColor: sanitizeAccentColor(String(rawSender.accentColor || '#4f46e5')),
      logoDataUrl: sanitizeLogoDataUrl(rawSender.logoDataUrl) || undefined,
      hideWatermark: Boolean(rawSender.hideWatermark),
    };

    const clients: ClientRecord[] = obj.clients
      .filter((c): c is Record<string, unknown> => Boolean(c && typeof c === 'object'))
      .map((c, idx) => {
        const cur = String(c.defaultCurrency || '') as CurrencyCode;
        return {
          id: String(c.id || `cli_restored_${idx}`),
          name: String(c.name || ''),
          company: String(c.company || ''),
          email: String(c.email || ''),
          address: String(c.address || ''),
          taxId: c.taxId ? String(c.taxId) : undefined,
          defaultCurrency: VALID_CURRENCIES.has(cur) ? cur : 'USD',
          createdAt: String(c.createdAt || new Date().toISOString()),
        };
      });

    const invoices: InvoiceRecord[] = obj.invoices
      .filter((inv): inv is Record<string, unknown> => Boolean(inv && typeof inv === 'object'))
      .map((inv, idx) => {
        const cur = String(inv.currency || 'USD') as CurrencyCode;
        const tpl = String(inv.template || 'swiss') as TemplateId;
        const statusRaw = String(inv.status || 'unpaid');
        const status =
          statusRaw === 'paid' || statusRaw === 'overdue' ? statusRaw : 'unpaid';
        const discountType = inv.discountType === 'fixed' ? 'fixed' : 'percent';
        const rawItems = Array.isArray(inv.items) ? inv.items : [];
        const items = rawItems
          .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
          .map((it, itemIdx) => ({
            id: String(it.id || `item_${idx}_${itemIdx}`),
            description: String(it.description || ''),
            quantity: Number.isFinite(Number(it.quantity)) ? Math.max(0, Number(it.quantity)) : 1,
            unitPrice: Number.isFinite(Number(it.unitPrice))
              ? Math.max(0, Number(it.unitPrice))
              : 0,
          }));

        return {
          id: String(inv.id || `inv_restored_${idx}`),
          invoiceNumber: String(inv.invoiceNumber || `INV-${idx + 1}`),
          issueDate: String(inv.issueDate || new Date().toISOString().slice(0, 10)),
          dueDate: String(inv.dueDate || new Date().toISOString().slice(0, 10)),
          status,
          paidAt: inv.paidAt ? String(inv.paidAt) : undefined,
          currency: VALID_CURRENCIES.has(cur) ? cur : 'USD',
          template: VALID_TEMPLATES.has(tpl) ? tpl : 'swiss',
          clientId: inv.clientId ? String(inv.clientId) : undefined,
          clientName: String(inv.clientName || ''),
          clientCompany: String(inv.clientCompany || ''),
          clientEmail: String(inv.clientEmail || ''),
          clientAddress: String(inv.clientAddress || ''),
          clientTaxId: inv.clientTaxId ? String(inv.clientTaxId) : undefined,
          items,
          discountType,
          discountValue: Number.isFinite(Number(inv.discountValue))
            ? Math.max(0, Number(inv.discountValue))
            : 0,
          taxRate: Number.isFinite(Number(inv.taxRate)) ? Math.max(0, Number(inv.taxRate)) : 0,
          notes: String(inv.notes || ''),
          paymentInstructions: String(inv.paymentInstructions || ''),
          createdAt: String(inv.createdAt || new Date().toISOString()),
          updatedAt: String(inv.updatedAt || new Date().toISOString()),
        };
      });

    return {
      ok: true,
      data: { sender, clients, invoices },
    };
  } catch {
    return { ok: false, error: 'Failed to parse JSON backup file. Check that the file is valid JSON.' };
  }
}
