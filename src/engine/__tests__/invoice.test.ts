import { describe, expect, it } from 'vitest';
import {
  calculateInvoiceTotals,
  formatMoney,
  getEffectiveStatus,
  getNextInvoiceNumber,
  incrementInvoiceNumber,
  summarizeLedgerByCurrency,
} from '../calculator';
import {
  escapeHtml,
  generateInvoiceHtml,
  sanitizeAccentColor,
  sanitizeLogoDataUrl,
} from '../htmlGenerator';
import {
  escapeCsvCell,
  generateTaxReadyCsv,
  parseLedgerBackup,
  serializeLedgerBackup,
} from '../ledgerExport';
import { buildSampleFreelancerLedger, createStarterInvoice } from '../sampleData';

describe('InvoiceSnap Local — Calculator, Ledger, Templates & Export Engine', () => {
  it('calculates subtotal, percentage/fixed discounts, tax, and currency rounding accurately', () => {
    const items = [
      { id: '1', description: 'Design Sprint', quantity: 2, unitPrice: 1250 },
      { id: '2', description: 'QA Hours', quantity: 3.5, unitPrice: 100 },
    ];
    // Subtotal = 2850, 10% discount = 285, taxable = 2565, 8.25% tax = 211.61, total = 2776.61
    const pct = calculateInvoiceTotals(items, 'percent', 10, 8.25, 'USD');
    expect(pct.subtotal).toBe(2850);
    expect(pct.discountAmount).toBe(285);
    expect(pct.taxableAmount).toBe(2565);
    expect(pct.taxAmount).toBe(211.61);
    expect(pct.total).toBe(2776.61);

    // Fixed discount exceeding subtotal is capped cleanly at subtotal
    const fixedOver = calculateInvoiceTotals(items, 'fixed', 99999, 10, 'EUR');
    expect(fixedOver.discountAmount).toBe(2850);
    expect(fixedOver.taxableAmount).toBe(0);
    expect(fixedOver.taxAmount).toBe(0);
    expect(fixedOver.total).toBe(0);

    // Zero-decimal VND rounding
    const vnd = calculateInvoiceTotals(
      [{ id: 'v1', description: 'Consulting', quantity: 1, unitPrice: 15500000 }],
      'percent',
      5,
      8,
      'VND'
    );
    expect(vnd.subtotal).toBe(15500000);
    expect(vnd.discountAmount).toBe(775000);
    expect(vnd.taxableAmount).toBe(14725000);
    expect(vnd.taxAmount).toBe(1178000);
    expect(vnd.total).toBe(15903000);
    expect(formatMoney(vnd.total, 'VND')).toContain('15');
  });

  it('clamps negative and NaN line item inputs safely', () => {
    const totals = calculateInvoiceTotals(
      [
        { id: '1', description: 'Bad', quantity: -5, unitPrice: 100 },
        { id: '2', description: 'NaN', quantity: Number.NaN, unitPrice: 200 },
        { id: '3', description: 'Good', quantity: 2, unitPrice: 50 },
      ],
      'percent',
      -20,
      -5,
      'GBP'
    );
    expect(totals.subtotal).toBe(100);
    expect(totals.discountAmount).toBe(0);
    expect(totals.taxAmount).toBe(0);
    expect(totals.total).toBe(100);
  });

  it('auto-detects overdue status when unpaid invoice is past due date', () => {
    expect(getEffectiveStatus({ status: 'paid', dueDate: '2025-01-01' }, '2026-06-01')).toBe('paid');
    expect(getEffectiveStatus({ status: 'unpaid', dueDate: '2026-05-01' }, '2026-06-01')).toBe(
      'overdue'
    );
    expect(getEffectiveStatus({ status: 'unpaid', dueDate: '2026-06-15' }, '2026-06-01')).toBe(
      'unpaid'
    );
  });

  it('auto-increments sequential invoice numbers and avoids collisions', () => {
    expect(getNextInvoiceNumber([], 2026)).toBe('INV-2026-001');
    expect(getNextInvoiceNumber(['INV-2026-001', 'INV-2026-004'], 2026)).toBe('INV-2026-005');
    expect(
      incrementInvoiceNumber('INV-2026-004', ['INV-2026-004', 'INV-2026-005'])
    ).toBe('INV-2026-006');
    expect(incrementInvoiceNumber('ACME-009', ['ACME-009'])).toBe('ACME-010');
  });

  it('summarizes multi-currency ledger totals strictly per currency', () => {
    const sample = buildSampleFreelancerLedger();
    const summaries = summarizeLedgerByCurrency(sample.invoices);
    const currencies = summaries.map((s) => s.currency);
    expect(currencies).toContain('USD');
    expect(currencies).toContain('EUR');
    expect(currencies).toContain('GBP');
    expect(currencies).toContain('VND');

    const usd = summaries.find((s) => s.currency === 'USD')!;
    expect(usd.invoiceCount).toBe(2);
    expect(usd.paidCount).toBe(1);
    expect(usd.unpaidCount).toBe(1);
    expect(usd.totalBilled).toBeCloseTo(usd.totalPaid + usd.totalUnpaid + usd.totalOverdue, 2);

    const eur = summaries.find((s) => s.currency === 'EUR')!;
    expect(eur.overdueCount).toBe(1);
    expect(eur.totalOverdue).toBeGreaterThan(0);
  });

  it('escapes HTML, sanitizes colors/logos strictly, and rejects SVG data URLs', () => {
    expect(escapeHtml(`<script>alert("x" & '1')</script>`)).toBe(
      '&lt;script&gt;alert(&quot;x&quot; &amp; &#39;1&#39;)&lt;/script&gt;'
    );
    expect(sanitizeAccentColor('#0f766e')).toBe('#0f766e');
    expect(sanitizeAccentColor('red; } body { display:none')).toBe('#4f46e5');
    expect(sanitizeLogoDataUrl('data:image/png;base64,iVBORw0KGgo=')).toBe(
      'data:image/png;base64,iVBORw0KGgo='
    );
    expect(
      sanitizeLogoDataUrl('data:image/svg+xml;base64,PHN2ZyBvbmxvYWQ9YWxlcnQoMSk+PC9zdmc+')
    ).toBe('');
  });

  it('renders all 3 templates cleanly, enforces Free vs Pro watermark/branding, and blocks XSS', () => {
    const sample = buildSampleFreelancerLedger();
    const hostileInvoice = {
      ...createStarterInvoice('INV-2026-099'),
      template: 'indigo' as const,
      clientCompany: '<script>alert("client")</script>Acme',
      notes: 'Pay fast <img src=x onerror=alert(1)>',
    };
    const hostileSender = {
      ...sample.sender,
      businessName: '<b>Studio</b><script>evil()</script>',
      accentColor: '#7c3aed',
      logoDataUrl: 'data:image/png;base64,iVBORw0KGgo=',
      hideWatermark: true,
    };

    // Free export: includes watermark, strips logo, falls back to swiss template
    const freeHtml = generateInvoiceHtml(hostileInvoice, hostileSender, {
      isPro: false,
      isDemoPreview: false,
    });
    expect(freeHtml).toContain('Created with InvoiceSnap Local');
    expect(freeHtml).not.toContain('data:image/png;base64,iVBORw0KGgo=');
    expect(freeHtml).not.toContain('<script>alert("client")</script>');
    expect(freeHtml).not.toContain('<script>evil()</script>');
    expect(freeHtml).not.toContain('<img src=x onerror=');

    // Pro export: removes watermark, embeds raster logo, uses Indigo template + custom accent
    const proHtml = generateInvoiceHtml(hostileInvoice, hostileSender, {
      isPro: true,
      isDemoPreview: false,
    });
    expect(proHtml).not.toContain('Created with InvoiceSnap Local');
    expect(proHtml).toContain('data:image/png;base64,iVBORw0KGgo=');
    expect(proHtml).toContain('--accent: #7c3aed');
    expect(proHtml).toContain('linear-gradient(135deg, #0f172a');

    // Classic template renders serif letterhead styling
    const classicHtml = generateInvoiceHtml(
      { ...hostileInvoice, template: 'classic' },
      hostileSender,
      { isPro: true }
    );
    expect(classicHtml).toContain('Georgia, "Times New Roman", serif');
  });

  it('exports tax-ready CSV with formula-injection protection', () => {
    expect(escapeCsvCell(`=CMD|' /C calc'!A0`)).toBe(`'=CMD|' /C calc'!A0`);
    expect(escapeCsvCell('=SUM(A1,B1)')).toBe(`"'=SUM(A1,B1)"`);
    expect(escapeCsvCell('+1234')).toBe("'+1234");
    expect(escapeCsvCell('Acme, "Inc."')).toBe('"Acme, ""Inc."""');

    const sample = buildSampleFreelancerLedger();
    const csv = generateTaxReadyCsv(sample.invoices);
    expect(csv).toContain('Invoice Number,Issue Date,Due Date,Status');
    expect(csv).toContain('INV-2026-001');
    expect(csv).toContain('INV-2026-005');
    expect(csv).toContain('VND');
  });

  it('roundtrips Full JSON Backup/Restore cleanly and rejects invalid or SVG-tainted backups', () => {
    const sample = buildSampleFreelancerLedger();
    const json = serializeLedgerBackup(
      {
        ...sample.sender,
        logoDataUrl: 'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=',
      },
      sample.clients,
      sample.invoices
    );

    const restored = parseLedgerBackup(json);
    expect(restored.ok).toBe(true);
    expect(restored.data?.invoices).toHaveLength(sample.invoices.length);
    expect(restored.data?.clients).toHaveLength(sample.clients.length);
    expect(restored.data?.sender.logoDataUrl).toBeUndefined();

    // Reject wrong app & malformed JSON
    expect(parseLedgerBackup('{"app":"OtherApp","invoices":[],"clients":[]}').ok).toBe(false);
    expect(parseLedgerBackup('{not valid json').ok).toBe(false);
  });
});
