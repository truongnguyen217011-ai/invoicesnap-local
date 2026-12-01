import { calculateInvoiceTotals, formatMoney, getEffectiveStatus } from './calculator';
import { InvoiceRecord, SenderProfile, TemplateId } from './types';

/**
 * Escapes all HTML-special characters to guarantee XSS safety in standalone HTML/PDF exports.
 */
export function escapeHtml(input: string): string {
  return String(input ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/`/g, '&#96;');
}

/**
 * Validates hex accent colors strictly to prevent CSS injection.
 */
export function sanitizeAccentColor(color: string): string {
  const trimmed = (color || '').trim();
  if (/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(trimmed)) {
    return trimmed;
  }
  return '#4f46e5';
}

/**
 * Permits ONLY safe raster base64 data URLs (PNG/JPEG/WebP/GIF) for embedded brand logos.
 * Strictly rejects SVG data URLs to prevent script execution inside standalone HTML/PDF reports.
 */
export function sanitizeLogoDataUrl(dataUrl?: string): string {
  if (!dataUrl) return '';
  const trimmed = dataUrl.trim();
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=\s]+$/i.test(trimmed)) {
    return trimmed.replace(/\s+/g, '');
  }
  return '';
}

function formatIsoDate(iso: string): string {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return escapeHtml(iso || '—');
  const [y, m, d] = iso.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  if (Number.isNaN(date.getTime())) return escapeHtml(iso);
  return escapeHtml(
    date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      timeZone: 'UTC',
    })
  );
}

function buildTemplateCss(template: TemplateId, accent: string): string {
  const base = `
    :root { --accent: ${accent}; }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 28px 18px;
      background: #f1f5f9;
      color: #0f172a;
      font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      line-height: 1.5;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .page {
      max-width: 820px;
      margin: 0 auto;
      background: #ffffff;
      border-radius: 12px;
      overflow: hidden;
      box-shadow: 0 12px 32px rgba(15, 23, 42, 0.08);
      border: 1px solid #e2e8f0;
    }
    .demo-banner {
      background: #fef3c7;
      color: #92400e;
      border-bottom: 1px solid #fde68a;
      padding: 8px 36px;
      font-size: 12px;
      font-weight: 700;
      text-align: center;
    }
    .inner { padding: 36px 40px 32px; }
    .logo {
      max-height: 52px;
      max-width: 170px;
      object-fit: contain;
      display: block;
      margin-bottom: 10px;
    }
    .row { display: flex; justify-content: space-between; align-items: flex-start; gap: 24px; flex-wrap: wrap; }
    .muted { color: #64748b; font-size: 12.5px; }
    .pre-line { white-space: pre-line; }
    .status-pill {
      display: inline-block;
      font-size: 11px;
      font-weight: 800;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      padding: 4px 10px;
      border-radius: 999px;
      margin-top: 8px;
    }
    .status-paid { background: #d1fae5; color: #047857; }
    .status-unpaid { background: #e0e7ff; color: #3730a3; }
    .status-overdue { background: #fee2e2; color: #b91c1c; }
    .meta-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 24px;
      margin: 28px 0;
      padding: 18px 20px;
      border-radius: 10px;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
    }
    .section-label {
      font-size: 10.5px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: #64748b;
      margin-bottom: 6px;
    }
    .party-name { font-size: 15px; font-weight: 700; color: #0f172a; }
    .meta-kv { display: flex; justify-content: space-between; font-size: 13px; margin-bottom: 5px; gap: 12px; }
    .meta-kv span:first-child { color: #64748b; }
    .meta-kv strong { color: #0f172a; font-variant-numeric: tabular-nums; }
    table { width: 100%; border-collapse: collapse; margin-top: 8px; }
    th {
      text-align: left;
      font-size: 11px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      padding: 11px 12px;
      color: #475569;
      border-bottom: 2px solid #e2e8f0;
    }
    td {
      padding: 12px;
      font-size: 13.5px;
      color: #1e293b;
      border-bottom: 1px solid #f1f5f9;
      vertical-align: top;
    }
    .num { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
    tr { break-inside: avoid; page-break-inside: avoid; }
    .totals-wrap {
      display: flex;
      justify-content: flex-end;
      margin-top: 22px;
      break-inside: avoid;
      page-break-inside: avoid;
    }
    .totals-box { width: 290px; max-width: 100%; }
    .tot-row {
      display: flex;
      justify-content: space-between;
      padding: 6px 0;
      font-size: 13.5px;
      color: #475569;
      font-variant-numeric: tabular-nums;
    }
    .tot-grand {
      display: flex;
      justify-content: space-between;
      padding: 12px 14px;
      margin-top: 8px;
      border-radius: 10px;
      background: var(--accent);
      color: #ffffff;
      font-size: 17px;
      font-weight: 800;
      font-variant-numeric: tabular-nums;
    }
    .notes-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 20px;
      margin-top: 30px;
      padding-top: 22px;
      border-top: 1px solid #e2e8f0;
      break-inside: avoid;
      page-break-inside: avoid;
    }
    .note-box {
      font-size: 12.5px;
      color: #334155;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      padding: 12px 14px;
    }
    .footer {
      padding: 14px 40px;
      background: #f8fafc;
      border-top: 1px solid #e2e8f0;
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 11.5px;
      color: #64748b;
      flex-wrap: wrap;
      gap: 8px;
    }
    @media print {
      body { background: #ffffff; padding: 0; }
      .page { box-shadow: none; border: none; border-radius: 0; max-width: none; }
    }
  `;

  if (template === 'indigo') {
    return `${base}
      .hdr {
        background: linear-gradient(135deg, #0f172a 0%, #1e1b4b 100%);
        color: #ffffff;
        padding: 34px 40px;
        border-bottom: 4px solid var(--accent);
      }
      .hdr .muted { color: #cbd5e1; }
      .hdr .logo { background: #ffffff; padding: 5px 8px; border-radius: 8px; }
      .inv-title { font-size: 30px; font-weight: 800; letter-spacing: -0.02em; margin: 0; color: #ffffff; }
      .biz-name { font-size: 19px; font-weight: 800; color: #ffffff; }
      th { background: #eef2ff; color: #312e81; border-bottom-color: #c7d2fe; }
    `;
  }

  if (template === 'classic') {
    return `${base}
      .page { border-top: 6px solid var(--accent); border-radius: 4px; }
      .hdr { padding: 34px 40px 20px; border-bottom: 3px double #cbd5e1; }
      .inv-title {
        font-family: Georgia, "Times New Roman", serif;
        font-size: 32px;
        font-weight: 700;
        letter-spacing: 0.04em;
        margin: 0;
        color: #0f172a;
      }
      .biz-name {
        font-family: Georgia, "Times New Roman", serif;
        font-size: 21px;
        font-weight: 700;
        color: #0f172a;
      }
      .meta-grid { background: #ffffff; border: 1px solid #cbd5e1; border-radius: 4px; }
      th { border-top: 1px solid #0f172a; border-bottom: 1px solid #0f172a; color: #0f172a; background: transparent; }
      .tot-grand { background: #0f172a; border-radius: 4px; border-left: 5px solid var(--accent); }
    `;
  }

  // Default: Minimalist Swiss
  return `${base}
    .hdr { padding: 36px 40px 22px; border-bottom: 2px solid #0f172a; }
    .inv-title { font-size: 32px; font-weight: 800; letter-spacing: -0.03em; margin: 0; color: #0f172a; }
    .biz-name { font-size: 18px; font-weight: 800; letter-spacing: -0.01em; color: #0f172a; }
    .accent-bar { height: 4px; background: var(--accent); width: 48px; margin-bottom: 12px; border-radius: 2px; }
    th { border-bottom: 2px solid #0f172a; color: #0f172a; }
  `;
}

export interface GenerateInvoiceHtmlOptions {
  isPro: boolean;
  isDemoPreview?: boolean;
  todayIso?: string;
}

/**
 * Generates a crisp, print-ready standalone HTML invoice document.
 * Enforces Free vs Pro gating for watermark, custom logo, brand accent, and executive templates.
 */
export function generateInvoiceHtml(
  invoice: InvoiceRecord,
  sender: SenderProfile,
  options: GenerateInvoiceHtmlOptions
): string {
  const canUseProStyling = options.isPro || Boolean(options.isDemoPreview);
  const effectiveTemplate: TemplateId = canUseProStyling ? invoice.template : 'swiss';
  const accent = canUseProStyling ? sanitizeAccentColor(sender.accentColor) : '#0f172a';
  const safeLogo = canUseProStyling ? sanitizeLogoDataUrl(sender.logoDataUrl) : '';
  const showWatermark = !options.isPro || !sender.hideWatermark || Boolean(options.isDemoPreview);

  const totals = calculateInvoiceTotals(
    invoice.items,
    invoice.discountType,
    invoice.discountValue,
    invoice.taxRate,
    invoice.currency
  );
  const status = getEffectiveStatus(invoice, options.todayIso);

  const safeBusinessName = escapeHtml(sender.businessName.trim() || 'Your Freelance Studio');
  const safeSenderEmail = escapeHtml(sender.email.trim());
  const safeSenderPhone = escapeHtml(sender.phone.trim());
  const safeSenderAddress = escapeHtml(sender.address.trim());
  const safeSenderTaxId = escapeHtml(sender.taxId.trim());

  const safeInvNumber = escapeHtml(invoice.invoiceNumber.trim() || 'INV-DRAFT');
  const safeClientName = escapeHtml(invoice.clientName.trim() || 'Client Name');
  const safeClientCompany = escapeHtml(invoice.clientCompany.trim());
  const safeClientEmail = escapeHtml(invoice.clientEmail.trim());
  const safeClientAddress = escapeHtml(invoice.clientAddress.trim());
  const safeClientTaxId = escapeHtml((invoice.clientTaxId || '').trim());

  const safeNotes = escapeHtml(invoice.notes.trim());
  const safePayment = escapeHtml(
    (invoice.paymentInstructions || sender.paymentInstructions || '').trim()
  );

  const statusLabel =
    status === 'paid' ? 'PAID' : status === 'overdue' ? 'OVERDUE' : 'UNPAID';
  const statusClass =
    status === 'paid'
      ? 'status-paid'
      : status === 'overdue'
        ? 'status-overdue'
        : 'status-unpaid';

  const itemRowsHtml =
    invoice.items.length > 0
      ? invoice.items
          .map((item) => {
            const qty = Number.isFinite(item.quantity) && item.quantity > 0 ? item.quantity : 0;
            const unit = Number.isFinite(item.unitPrice) && item.unitPrice > 0 ? item.unitPrice : 0;
            const lineTotal = qty * unit;
            return `
              <tr>
                <td><strong>${escapeHtml(item.description.trim() || 'Consulting / Service Item')}</strong></td>
                <td class="num">${escapeHtml(String(qty))}</td>
                <td class="num">${escapeHtml(formatMoney(unit, invoice.currency))}</td>
                <td class="num"><strong>${escapeHtml(formatMoney(lineTotal, invoice.currency))}</strong></td>
              </tr>`;
          })
          .join('')
      : `<tr><td colspan="4" class="muted" style="text-align:center;padding:24px">No line items added yet.</td></tr>`;

  const discountLabel =
    invoice.discountType === 'percent'
      ? `Discount (${Number(invoice.discountValue) || 0}%)`
      : 'Discount';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Invoice ${safeInvNumber} — ${safeClientCompany || safeClientName}</title>
  <style>${buildTemplateCss(effectiveTemplate, accent)}</style>
</head>
<body>
  <div class="page">
    ${
      options.isDemoPreview && !options.isPro
        ? `<div class="demo-banner">PRO TEMPLATE PREVIEW — Upgrade to InvoiceSnap Local Pro ($5 Early Bird code SNAP5) to export clean unbranded PDFs with all 3 templates.</div>`
        : ''
    }
    <header class="hdr">
      <div class="row">
        <div>
          ${effectiveTemplate === 'swiss' ? '<div class="accent-bar"></div>' : ''}
          ${safeLogo ? `<img src="${safeLogo}" alt="${safeBusinessName} logo" class="logo" />` : ''}
          <div class="biz-name">${safeBusinessName}</div>
          <div class="muted pre-line" style="margin-top:4px">${[
            safeSenderAddress,
            [safeSenderEmail, safeSenderPhone].filter(Boolean).join(' · '),
            safeSenderTaxId ? `Tax ID: ${safeSenderTaxId}` : '',
          ]
            .filter(Boolean)
            .join('\n')}</div>
        </div>
        <div style="text-align:right">
          <h1 class="inv-title">INVOICE</h1>
          <div style="font-size:15px;font-weight:700;margin-top:4px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace">${safeInvNumber}</div>
          <div><span class="status-pill ${statusClass}">${statusLabel}</span></div>
        </div>
      </div>
    </header>

    <main class="inner">
      <section class="meta-grid">
        <div>
          <div class="section-label">Bill To</div>
          <div class="party-name">${safeClientCompany || safeClientName}</div>
          ${safeClientCompany && safeClientName ? `<div class="muted" style="margin-top:2px">Attn: ${safeClientName}</div>` : ''}
          ${safeClientEmail ? `<div class="muted">${safeClientEmail}</div>` : ''}
          ${safeClientAddress ? `<div class="muted pre-line" style="margin-top:4px">${safeClientAddress}</div>` : ''}
          ${safeClientTaxId ? `<div class="muted" style="margin-top:4px">Tax ID: ${safeClientTaxId}</div>` : ''}
        </div>
        <div>
          <div class="section-label">Invoice Details</div>
          <div class="meta-kv"><span>Issue Date</span><strong>${formatIsoDate(invoice.issueDate)}</strong></div>
          <div class="meta-kv"><span>Due Date</span><strong>${formatIsoDate(invoice.dueDate)}</strong></div>
          <div class="meta-kv"><span>Currency</span><strong>${escapeHtml(invoice.currency)}</strong></div>
          ${
            status === 'paid' && invoice.paidAt
              ? `<div class="meta-kv"><span>Paid On</span><strong>${formatIsoDate(invoice.paidAt)}</strong></div>`
              : ''
          }
          <div class="meta-kv" style="margin-top:8px;padding-top:8px;border-top:1px solid #e2e8f0">
            <span>Amount Due</span>
            <strong style="color:var(--accent);font-size:15px">${escapeHtml(
              formatMoney(status === 'paid' ? 0 : totals.total, invoice.currency)
            )}</strong>
          </div>
        </div>
      </section>

      <table>
        <thead>
          <tr>
            <th style="width:52%">Description</th>
            <th class="num" style="width:12%">Qty</th>
            <th class="num" style="width:18%">Unit Price</th>
            <th class="num" style="width:18%">Amount</th>
          </tr>
        </thead>
        <tbody>
          ${itemRowsHtml}
        </tbody>
      </table>

      <div class="totals-wrap">
        <div class="totals-box">
          <div class="tot-row">
            <span>Subtotal</span>
            <strong>${escapeHtml(formatMoney(totals.subtotal, invoice.currency))}</strong>
          </div>
          ${
            totals.discountAmount > 0
              ? `<div class="tot-row" style="color:#047857">
                  <span>${escapeHtml(discountLabel)}</span>
                  <strong>−${escapeHtml(formatMoney(totals.discountAmount, invoice.currency))}</strong>
                </div>`
              : ''
          }
          ${
            invoice.taxRate > 0
              ? `<div class="tot-row">
                  <span>Tax (${escapeHtml(String(invoice.taxRate))}%)</span>
                  <strong>${escapeHtml(formatMoney(totals.taxAmount, invoice.currency))}</strong>
                </div>`
              : ''
          }
          <div class="tot-grand">
            <span>Total (${escapeHtml(invoice.currency)})</span>
            <span>${escapeHtml(formatMoney(totals.total, invoice.currency))}</span>
          </div>
        </div>
      </div>

      ${
        safePayment || safeNotes
          ? `<section class="notes-grid">
              <div class="note-box">
                <div class="section-label">Payment Instructions</div>
                <div class="pre-line">${safePayment || 'Bank transfer or card payment upon receipt.'}</div>
              </div>
              <div class="note-box">
                <div class="section-label">Notes &amp; Terms</div>
                <div class="pre-line">${safeNotes || 'Thank you for your business!'}</div>
              </div>
            </section>`
          : ''
      }
    </main>

    <footer class="footer">
      <div>${safeBusinessName}${safeSenderEmail ? ` · ${safeSenderEmail}` : ''}</div>
      <div>${showWatermark ? 'Created with InvoiceSnap Local' : `Invoice ${safeInvNumber}`}</div>
    </footer>
  </div>
</body>
</html>`;
}
