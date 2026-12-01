import {
  CurrencyCode,
  CurrencyLedgerSummary,
  DiscountType,
  InvoiceRecord,
  InvoiceStatus,
  InvoiceTotals,
  LineItem,
} from './types';

export interface CurrencyMeta {
  code: CurrencyCode;
  symbol: string;
  label: string;
  decimals: number;
  locale: string;
}

export const CURRENCIES: Record<CurrencyCode, CurrencyMeta> = {
  USD: { code: 'USD', symbol: '$', label: 'USD ($) — US Dollar', decimals: 2, locale: 'en-US' },
  EUR: { code: 'EUR', symbol: '€', label: 'EUR (€) — Euro', decimals: 2, locale: 'en-IE' },
  GBP: { code: 'GBP', symbol: '£', label: 'GBP (£) — British Pound', decimals: 2, locale: 'en-GB' },
  VND: { code: 'VND', symbol: '₫', label: 'VND (₫) — Vietnamese Dong', decimals: 0, locale: 'vi-VN' },
  CAD: { code: 'CAD', symbol: 'CA$', label: 'CAD (CA$) — Canadian Dollar', decimals: 2, locale: 'en-CA' },
  AUD: { code: 'AUD', symbol: 'A$', label: 'AUD (A$) — Australian Dollar', decimals: 2, locale: 'en-AU' },
};

export const CURRENCY_LIST: CurrencyMeta[] = Object.values(CURRENCIES);

export function roundCurrency(amount: number, currency: CurrencyCode): number {
  const safe = Number.isFinite(amount) ? amount : 0;
  const decimals = CURRENCIES[currency]?.decimals ?? 2;
  const factor = Math.pow(10, decimals);
  return Math.round((safe + Number.EPSILON) * factor) / factor;
}

export function formatMoney(amount: number, currency: CurrencyCode): string {
  const meta = CURRENCIES[currency] || CURRENCIES.USD;
  const rounded = roundCurrency(amount, currency);
  try {
    return new Intl.NumberFormat(meta.locale, {
      style: 'currency',
      currency: meta.code,
      minimumFractionDigits: meta.decimals,
      maximumFractionDigits: meta.decimals,
    }).format(rounded);
  } catch {
    return `${meta.symbol}${rounded.toFixed(meta.decimals)}`;
  }
}

function clampNonNegative(n: number): number {
  if (!Number.isFinite(n) || n < 0) return 0;
  return n;
}

/**
 * Calculates subtotal, discount, taxable base, tax, and grand total with strict rounding.
 */
export function calculateInvoiceTotals(
  items: LineItem[],
  discountType: DiscountType,
  discountValue: number,
  taxRate: number,
  currency: CurrencyCode
): InvoiceTotals {
  const rawSubtotal = items.reduce((sum, item) => {
    const qty = clampNonNegative(Number(item.quantity));
    const price = clampNonNegative(Number(item.unitPrice));
    return sum + qty * price;
  }, 0);

  const subtotal = roundCurrency(rawSubtotal, currency);

  const cleanDiscountVal = clampNonNegative(Number(discountValue));
  let rawDiscount = 0;
  if (discountType === 'percent') {
    const cappedPct = Math.min(100, cleanDiscountVal);
    rawDiscount = subtotal * (cappedPct / 100);
  } else {
    rawDiscount = Math.min(subtotal, cleanDiscountVal);
  }
  const discountAmount = roundCurrency(Math.min(subtotal, rawDiscount), currency);

  const taxableAmount = roundCurrency(Math.max(0, subtotal - discountAmount), currency);

  const cleanTaxRate = Math.min(100, clampNonNegative(Number(taxRate)));
  const taxAmount = roundCurrency(taxableAmount * (cleanTaxRate / 100), currency);

  const total = roundCurrency(taxableAmount + taxAmount, currency);

  return {
    subtotal,
    discountAmount,
    taxableAmount,
    taxAmount,
    total,
  };
}

/**
 * Computes effective payment status: an unpaid invoice whose dueDate is strictly before
 * `todayIso` (YYYY-MM-DD) is automatically surfaced as 'overdue'.
 */
export function getEffectiveStatus(
  invoice: Pick<InvoiceRecord, 'status' | 'dueDate'>,
  todayIso?: string
): InvoiceStatus {
  if (invoice.status === 'paid') return 'paid';
  if (invoice.status === 'overdue') return 'overdue';
  const today = todayIso || new Date().toISOString().slice(0, 10);
  if (invoice.dueDate && /^\d{4}-\d{2}-\d{2}$/.test(invoice.dueDate) && invoice.dueDate < today) {
    return 'overdue';
  }
  return 'unpaid';
}

/**
 * Generates the next sequential invoice number from existing invoices (e.g. INV-2026-004 -> INV-2026-005).
 */
export function getNextInvoiceNumber(
  existingNumbers: string[],
  year = new Date().getFullYear()
): string {
  const prefix = `INV-${year}-`;
  let maxSeq = 0;
  let padWidth = 3;

  for (const num of existingNumbers) {
    const trimmed = (num || '').trim();
    const match = trimmed.match(/(\d+)$/);
    if (!match) continue;
    const seq = parseInt(match[1], 10);
    if (!Number.isFinite(seq)) continue;
    // Prefer matching the current year prefix if present, otherwise track highest trailing number
    if (trimmed.toUpperCase().startsWith(prefix)) {
      if (seq > maxSeq) {
        maxSeq = seq;
        padWidth = Math.max(3, match[1].length);
      }
    } else if (maxSeq === 0 && seq > 0) {
      // Fallback if user has custom prefixes like BILL-009
      maxSeq = seq;
      padWidth = Math.max(3, match[1].length);
    }
  }

  return `${prefix}${String(maxSeq + 1).padStart(padWidth, '0')}`;
}

/**
 * Increments a single invoice number while preserving its custom prefix (e.g. ACME-009 -> ACME-010).
 */
export function incrementInvoiceNumber(currentNumber: string, allExisting: string[]): string {
  const trimmed = (currentNumber || '').trim();
  const match = trimmed.match(/^(.*?)(\d+)$/);
  if (!match) {
    return getNextInvoiceNumber(allExisting);
  }
  const [, prefix, digits] = match;
  const width = Math.max(3, digits.length);
  const existingSet = new Set(allExisting.map((n) => n.trim().toUpperCase()));

  let nextSeq = parseInt(digits, 10) + 1;
  let candidate = `${prefix}${String(nextSeq).padStart(width, '0')}`;
  while (existingSet.has(candidate.toUpperCase())) {
    nextSeq += 1;
    candidate = `${prefix}${String(nextSeq).padStart(width, '0')}`;
  }
  return candidate;
}

/**
 * Aggregates ledger totals grouped by currency (never naively sums USD + VND together!).
 */
export function summarizeLedgerByCurrency(
  invoices: InvoiceRecord[],
  todayIso?: string
): CurrencyLedgerSummary[] {
  const map = new Map<CurrencyCode, CurrencyLedgerSummary>();

  for (const inv of invoices) {
    const totals = calculateInvoiceTotals(
      inv.items,
      inv.discountType,
      inv.discountValue,
      inv.taxRate,
      inv.currency
    );
    const effStatus = getEffectiveStatus(inv, todayIso);

    let bucket = map.get(inv.currency);
    if (!bucket) {
      bucket = {
        currency: inv.currency,
        invoiceCount: 0,
        paidCount: 0,
        unpaidCount: 0,
        overdueCount: 0,
        totalBilled: 0,
        totalPaid: 0,
        totalUnpaid: 0,
        totalOverdue: 0,
      };
      map.set(inv.currency, bucket);
    }

    bucket.invoiceCount += 1;
    bucket.totalBilled = roundCurrency(bucket.totalBilled + totals.total, inv.currency);

    if (effStatus === 'paid') {
      bucket.paidCount += 1;
      bucket.totalPaid = roundCurrency(bucket.totalPaid + totals.total, inv.currency);
    } else if (effStatus === 'overdue') {
      bucket.overdueCount += 1;
      bucket.totalOverdue = roundCurrency(bucket.totalOverdue + totals.total, inv.currency);
    } else {
      bucket.unpaidCount += 1;
      bucket.totalUnpaid = roundCurrency(bucket.totalUnpaid + totals.total, inv.currency);
    }
  }

  return Array.from(map.values()).sort((a, b) => b.invoiceCount - a.invoiceCount);
}
