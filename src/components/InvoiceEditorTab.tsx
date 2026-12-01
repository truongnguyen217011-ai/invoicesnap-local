import React, { useMemo, useRef, useState } from 'react';
import {
  Check,
  CopyPlus,
  Download,
  FilePlus2,
  FileText,
  Image as ImageIcon,
  Lock,
  Palette,
  Plus,
  Printer,
  Save,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { FREE_MAX_INVOICES } from '../config';
import {
  calculateInvoiceTotals,
  CURRENCY_LIST,
  formatMoney,
} from '../engine/calculator';
import { generateInvoiceHtml, sanitizeLogoDataUrl } from '../engine/htmlGenerator';
import {
  ClientRecord,
  CurrencyCode,
  DiscountType,
  InvoiceRecord,
  InvoiceStatus,
  SenderProfile,
  TemplateId,
} from '../engine/types';
import { Translations } from '../i18n';
import { downloadTextFile, printHtmlDocument } from '../lib/print';

interface InvoiceEditorTabProps {
  t: Translations;
  isPro: boolean;
  isDemoMode: boolean;
  invoice: InvoiceRecord;
  sender: SenderProfile;
  clients: ClientRecord[];
  savedInvoiceCount: number;
  isExistingInLedger: boolean;
  onChangeInvoice: (next: InvoiceRecord) => void;
  onChangeSender: (next: SenderProfile) => void;
  onSaveToLedger: () => boolean;
  onNewBlankInvoice: () => void;
  onDuplicateInvoice: () => void;
  onOpenProModal: () => void;
}

const ACCENT_PRESETS = [
  '#4f46e5',
  '#0f766e',
  '#2563eb',
  '#7c3aed',
  '#be123c',
  '#0f172a',
];

export const InvoiceEditorTab: React.FC<InvoiceEditorTabProps> = ({
  t,
  isPro,
  isDemoMode,
  invoice,
  sender,
  clients,
  savedInvoiceCount,
  isExistingInLedger,
  onChangeInvoice,
  onChangeSender,
  onSaveToLedger,
  onNewBlankInvoice,
  onDuplicateInvoice,
  onOpenProModal,
}) => {
  const logoInputRef = useRef<HTMLInputElement>(null);
  const [savedNotice, setSavedNotice] = useState(false);
  const [printError, setPrintError] = useState<string | null>(null);

  const canPreviewPro = isPro || isDemoMode;
  const safeLogo = useMemo(() => sanitizeLogoDataUrl(sender.logoDataUrl), [sender.logoDataUrl]);

  const totals = useMemo(
    () =>
      calculateInvoiceTotals(
        invoice.items,
        invoice.discountType,
        invoice.discountValue,
        invoice.taxRate,
        invoice.currency
      ),
    [invoice.items, invoice.discountType, invoice.discountValue, invoice.taxRate, invoice.currency]
  );

  const previewHtml = useMemo(
    () =>
      generateInvoiceHtml(invoice, sender, {
        isPro,
        isDemoPreview: !isPro && (isDemoMode || invoice.template !== 'swiss'),
      }),
    [invoice, sender, isPro, isDemoMode]
  );

  const usingProTemplateWhileFree = !isPro && invoice.template !== 'swiss';

  const handlePrintPdf = () => {
    setPrintError(null);
    if (usingProTemplateWhileFree) {
      onOpenProModal();
      return;
    }
    const html = generateInvoiceHtml(invoice, sender, {
      isPro,
      isDemoPreview: false,
    });
    const res = printHtmlDocument(html);
    if (!res.ok && res.error) {
      setPrintError(res.error);
    }
  };

  const handleDownloadHtml = () => {
    if (usingProTemplateWhileFree) {
      onOpenProModal();
      return;
    }
    const html = generateInvoiceHtml(invoice, sender, {
      isPro,
      isDemoPreview: false,
    });
    const slug = (invoice.invoiceNumber || 'invoice')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    downloadTextFile(`${slug || 'invoice'}.html`, html, 'text/html;charset=utf-8');
  };

  const handleSaveClick = () => {
    const ok = onSaveToLedger();
    if (ok) {
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 2000);
    }
  };

  const handleLogoUpload = (file: File) => {
    if (!isPro) {
      onOpenProModal();
      return;
    }
    if (!/^image\/(png|jpeg|jpg|webp|gif)$/i.test(file.type)) {
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      onChangeSender({
        ...sender,
        logoDataUrl: String(reader.result || ''),
      });
    };
    reader.readAsDataURL(file);
  };

  const updateItem = (id: string, patch: Partial<{ description: string; quantity: number; unitPrice: number }>) => {
    onChangeInvoice({
      ...invoice,
      items: invoice.items.map((item) => (item.id === id ? { ...item, ...patch } : item)),
      updatedAt: new Date().toISOString(),
    });
  };

  const addLineItem = () => {
    onChangeInvoice({
      ...invoice,
      items: [
        ...invoice.items,
        {
          id: `li_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          description: '',
          quantity: 1,
          unitPrice: 0,
        },
      ],
      updatedAt: new Date().toISOString(),
    });
  };

  const removeLineItem = (id: string) => {
    onChangeInvoice({
      ...invoice,
      items: invoice.items.filter((it) => it.id !== id),
      updatedAt: new Date().toISOString(),
    });
  };

  const handleSelectClient = (clientId: string) => {
    const client = clients.find((c) => c.id === clientId);
    if (!client) return;
    onChangeInvoice({
      ...invoice,
      clientId: client.id,
      clientName: client.name,
      clientCompany: client.company,
      clientEmail: client.email,
      clientAddress: client.address,
      clientTaxId: client.taxId,
      currency: client.defaultCurrency || invoice.currency,
      updatedAt: new Date().toISOString(),
    });
  };

  const templates: Array<{ id: TemplateId; name: string; proOnly: boolean }> = [
    { id: 'swiss', name: t.tplSwiss, proOnly: false },
    { id: 'indigo', name: t.tplIndigo, proOnly: true },
    { id: 'classic', name: t.tplClassic, proOnly: true },
  ];

  const atFreeSaveLimit =
    !isPro && !isDemoMode && !isExistingInLedger && savedInvoiceCount >= FREE_MAX_INVOICES;

  return (
    <div className="space-y-4">
      {/* Top Action Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onNewBlankInvoice}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-700 hover:bg-slate-100 transition"
          >
            <FilePlus2 className="w-3.5 h-3.5" />
            {t.newBlankInvoiceBtn}
          </button>
          <button
            type="button"
            onClick={onDuplicateInvoice}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-700 hover:bg-slate-100 transition"
          >
            {!canPreviewPro ? <Lock className="w-3.5 h-3.5 text-indigo-600" /> : <CopyPlus className="w-3.5 h-3.5" />}
            {t.duplicateInvoiceBtn}
          </button>
          <button
            type="button"
            onClick={handleSaveClick}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition ${
              atFreeSaveLimit
                ? 'bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100'
                : 'bg-emerald-600 text-white hover:bg-emerald-700'
            }`}
          >
            {savedNotice ? (
              <Check className="w-3.5 h-3.5" />
            ) : atFreeSaveLimit ? (
              <Lock className="w-3.5 h-3.5" />
            ) : (
              <Save className="w-3.5 h-3.5" />
            )}
            {savedNotice
              ? t.savedToast
              : atFreeSaveLimit
                ? `Free Cap (${FREE_MAX_INVOICES}/${FREE_MAX_INVOICES}) — Upgrade`
                : t.saveToLedgerBtn}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleDownloadHtml}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50 transition"
          >
            {usingProTemplateWhileFree ? <Lock className="w-3.5 h-3.5 text-indigo-600" /> : <Download className="w-3.5 h-3.5" />}
            {t.downloadHtmlBtn}
          </button>
          <button
            type="button"
            onClick={handlePrintPdf}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-extrabold shadow-sm hover:bg-indigo-700 transition"
          >
            {usingProTemplateWhileFree ? <Lock className="w-3.5 h-3.5" /> : <Printer className="w-3.5 h-3.5" />}
            {t.printPdfBtn}
          </button>
        </div>
      </div>

      {printError && (
        <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-2.5 text-xs text-amber-800">
          {printError}
        </div>
      )}

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Structured Invoice Form */}
        <div className="xl:col-span-6 space-y-5">
          {/* Template & Brand Studio Card */}
          <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                <Palette className="w-4 h-4 text-indigo-600" />
                {t.templateLabel} &amp; Branding
              </h2>
              {!isPro && (
                <button
                  type="button"
                  onClick={onOpenProModal}
                  className="text-[11px] font-bold text-indigo-600 hover:underline"
                >
                  Unlock 3 Templates + No Watermark ($5) →
                </button>
              )}
            </div>

            <div className="grid grid-cols-3 gap-2">
              {templates.map((tpl) => {
                const active = invoice.template === tpl.id;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => {
                      onChangeInvoice({
                        ...invoice,
                        template: tpl.id,
                        updatedAt: new Date().toISOString(),
                      });
                    }}
                    className={`p-2.5 rounded-xl border text-left transition ${
                      active
                        ? 'border-indigo-600 bg-indigo-50/70 ring-2 ring-indigo-200'
                        : 'border-slate-200 bg-slate-50/60 hover:bg-slate-100'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-bold text-slate-900 truncate">{tpl.name}</span>
                      {tpl.proOnly && !isPro && (
                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-700 text-[9px] font-extrabold shrink-0">
                          <Lock className="w-2.5 h-2.5" /> PRO
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Accent Color + Logo + Watermark Row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Brand Accent Color {!isPro && <span className="text-indigo-600">(Pro)</span>}
                </label>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {ACCENT_PRESETS.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      aria-label={`Select accent ${hex}`}
                      onClick={() => {
                        if (!canPreviewPro) {
                          onOpenProModal();
                          return;
                        }
                        onChangeSender({ ...sender, accentColor: hex });
                      }}
                      className={`w-6 h-6 rounded-full border-2 transition ${
                        sender.accentColor.toLowerCase() === hex
                          ? 'border-slate-900 scale-110'
                          : 'border-white shadow'
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                  <input
                    type="color"
                    value={sender.accentColor}
                    onChange={(e) => {
                      if (!canPreviewPro) {
                        onOpenProModal();
                        return;
                      }
                      onChangeSender({ ...sender, accentColor: e.target.value });
                    }}
                    className="w-7 h-6 rounded cursor-pointer border border-slate-300"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Business Logo (PNG/JPG/WebP) {!isPro && <span className="text-indigo-600">(Pro)</span>}
                </label>
                <input
                  ref={logoInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleLogoUpload(file);
                    e.target.value = '';
                  }}
                />
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (!isPro) {
                        onOpenProModal();
                      } else {
                        logoInputRef.current?.click();
                      }
                    }}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-slate-50 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition"
                  >
                    {!isPro ? <Lock className="w-3 h-3" /> : <ImageIcon className="w-3.5 h-3.5" />}
                    {safeLogo ? 'Replace' : 'Upload Logo'}
                  </button>
                  {safeLogo && (
                    <>
                      <img
                        src={safeLogo}
                        alt="Logo preview"
                        className="h-7 max-w-[80px] object-contain rounded border border-slate-200 p-0.5 bg-white"
                      />
                      <button
                        type="button"
                        onClick={() => onChangeSender({ ...sender, logoDataUrl: undefined })}
                        className="text-slate-400 hover:text-rose-600"
                        aria-label="Remove logo"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>

            <label className="flex items-center justify-between px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer">
              <div>
                <div className="text-xs font-bold text-slate-800">
                  Remove &quot;Created with InvoiceSnap Local&quot; Footer
                </div>
                <div className="text-[11px] text-slate-500">
                  Clean white-label PDF footer with only your business brand
                </div>
              </div>
              <input
                type="checkbox"
                checked={isPro && sender.hideWatermark}
                onChange={(e) => {
                  if (!isPro) {
                    onOpenProModal();
                    return;
                  }
                  onChangeSender({ ...sender, hideWatermark: e.target.checked });
                }}
                className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500"
              />
            </label>
          </section>

          {/* Invoice Meta (Number, Dates, Currency, Status) */}
          <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-3.5">
            <h2 className="text-sm font-extrabold text-slate-900">{t.detailsSectionTitle}</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Invoice #
                </label>
                <input
                  type="text"
                  value={invoice.invoiceNumber}
                  onChange={(e) =>
                    onChangeInvoice({ ...invoice, invoiceNumber: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Currency
                </label>
                <select
                  value={invoice.currency}
                  onChange={(e) =>
                    onChangeInvoice({
                      ...invoice,
                      currency: e.target.value as CurrencyCode,
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  {CURRENCY_LIST.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.code} ({c.symbol})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Payment Status
                </label>
                <select
                  value={invoice.status}
                  onChange={(e) => {
                    const nextStatus = e.target.value as InvoiceStatus;
                    onChangeInvoice({
                      ...invoice,
                      status: nextStatus,
                      paidAt:
                        nextStatus === 'paid'
                          ? invoice.paidAt || new Date().toISOString().slice(0, 10)
                          : undefined,
                    });
                  }}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="unpaid">{t.statusUnpaid}</option>
                  <option value="paid">{t.statusPaid}</option>
                  <option value="overdue">{t.statusOverdue}</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Issue Date
                </label>
                <input
                  type="date"
                  value={invoice.issueDate}
                  onChange={(e) => onChangeInvoice({ ...invoice, issueDate: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Due Date
                </label>
                <input
                  type="date"
                  value={invoice.dueDate}
                  onChange={(e) => onChangeInvoice({ ...invoice, dueDate: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>
          </section>

          {/* From (Sender) & Bill To (Client) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 space-y-2.5">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                {t.senderSectionTitle}
              </h3>
              <input
                type="text"
                value={sender.businessName}
                onChange={(e) => onChangeSender({ ...sender, businessName: e.target.value })}
                placeholder="Your Studio / Name"
                className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-900"
              />
              <input
                type="email"
                value={sender.email}
                onChange={(e) => onChangeSender({ ...sender, email: e.target.value })}
                placeholder="billing@yourstudio.com"
                className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs text-slate-900"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={sender.phone}
                  onChange={(e) => onChangeSender({ ...sender, phone: e.target.value })}
                  placeholder="Phone"
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs text-slate-900"
                />
                <input
                  type="text"
                  value={sender.taxId}
                  onChange={(e) => onChangeSender({ ...sender, taxId: e.target.value })}
                  placeholder="Tax ID / EIN"
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs text-slate-900"
                />
              </div>
              <textarea
                rows={2}
                value={sender.address}
                onChange={(e) => onChangeSender({ ...sender, address: e.target.value })}
                placeholder="Business address"
                className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs text-slate-900"
              />
            </section>

            <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                  {t.clientSectionTitle}
                </h3>
                {clients.length > 0 && (
                  <select
                    value={invoice.clientId || ''}
                    onChange={(e) => handleSelectClient(e.target.value)}
                    className="text-[11px] font-semibold border border-indigo-200 bg-indigo-50 text-indigo-700 rounded-md px-2 py-0.5 max-w-[140px]"
                  >
                    <option value="">Autofill client…</option>
                    {clients.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.company || c.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>
              <input
                type="text"
                value={invoice.clientCompany}
                onChange={(e) =>
                  onChangeInvoice({ ...invoice, clientCompany: e.target.value })
                }
                placeholder="Client Company"
                className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-900"
              />
              <input
                type="text"
                value={invoice.clientName}
                onChange={(e) => onChangeInvoice({ ...invoice, clientName: e.target.value })}
                placeholder="Contact Person"
                className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs text-slate-900"
              />
              <input
                type="email"
                value={invoice.clientEmail}
                onChange={(e) => onChangeInvoice({ ...invoice, clientEmail: e.target.value })}
                placeholder="client@company.com"
                className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs text-slate-900"
              />
              <textarea
                rows={2}
                value={invoice.clientAddress}
                onChange={(e) =>
                  onChangeInvoice({ ...invoice, clientAddress: e.target.value })
                }
                placeholder="Client billing address"
                className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs text-slate-900"
              />
            </section>
          </div>

          {/* Line Items */}
          <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold text-slate-900">{t.itemsSectionTitle}</h2>
              <button
                type="button"
                onClick={addLineItem}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 text-xs font-bold hover:bg-indigo-100 transition"
              >
                <Plus className="w-3.5 h-3.5" />
                {t.addLineItemBtn}
              </button>
            </div>

            <div className="space-y-2">
              {invoice.items.map((item) => (
                <div
                  key={item.id}
                  className="grid grid-cols-12 gap-2 items-center p-2 rounded-xl bg-slate-50 border border-slate-200/80"
                >
                  <input
                    type="text"
                    value={item.description}
                    onChange={(e) => updateItem(item.id, { description: e.target.value })}
                    placeholder="Service / Deliverable description"
                    className="col-span-12 sm:col-span-6 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs text-slate-900"
                  />
                  <input
                    type="number"
                    min={0}
                    step="any"
                    value={item.quantity}
                    onChange={(e) =>
                      updateItem(item.id, { quantity: parseFloat(e.target.value) || 0 })
                    }
                    placeholder="Qty"
                    aria-label="Quantity"
                    className="col-span-4 sm:col-span-2 px-2 py-1.5 rounded-lg border border-slate-300 bg-white text-xs text-right font-mono text-slate-900"
                  />
                  <input
                    type="number"
                    min={0}
                    step="any"
                    value={item.unitPrice}
                    onChange={(e) =>
                      updateItem(item.id, { unitPrice: parseFloat(e.target.value) || 0 })
                    }
                    placeholder="Rate"
                    aria-label="Unit price"
                    className="col-span-6 sm:col-span-3 px-2 py-1.5 rounded-lg border border-slate-300 bg-white text-xs text-right font-mono text-slate-900"
                  />
                  <button
                    type="button"
                    onClick={() => removeLineItem(item.id)}
                    aria-label="Remove item"
                    className="col-span-2 sm:col-span-1 flex justify-center p-1.5 text-slate-400 hover:text-rose-600 transition"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </section>

          {/* Discount, Tax, Payment Instructions & Notes */}
          <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
            <h2 className="text-sm font-extrabold text-slate-900">{t.totalsSectionTitle}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Discount Type
                </label>
                <select
                  value={invoice.discountType}
                  onChange={(e) =>
                    onChangeInvoice({
                      ...invoice,
                      discountType: e.target.value as DiscountType,
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white text-slate-900"
                >
                  <option value="percent">Percent (%)</option>
                  <option value="fixed">Fixed ({invoice.currency})</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Discount Value
                </label>
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={invoice.discountValue}
                  onChange={(e) =>
                    onChangeInvoice({
                      ...invoice,
                      discountValue: Math.max(0, parseFloat(e.target.value) || 0),
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono text-slate-900"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Tax / VAT (%)
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  step="any"
                  value={invoice.taxRate}
                  onChange={(e) =>
                    onChangeInvoice({
                      ...invoice,
                      taxRate: Math.max(0, Math.min(100, parseFloat(e.target.value) || 0)),
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono text-slate-900"
                />
              </div>
            </div>

            {/* Live Totals Summary Bar */}
            <div className="rounded-xl bg-slate-900 text-white p-4 grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <div className="text-[10px] uppercase tracking-wider text-slate-400">
                  {t.subtotal}
                </div>
                <div className="text-xs font-bold font-mono mt-0.5">
                  {formatMoney(totals.subtotal, invoice.currency)}
                </div>
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-wider text-slate-400">
                  {t.discount}
                </div>
                <div className="text-xs font-bold font-mono text-emerald-300 mt-0.5">
                  −{formatMoney(totals.discountAmount, invoice.currency)}
                </div>
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-wider text-slate-400">
                  {t.tax} ({invoice.taxRate}%)
                </div>
                <div className="text-xs font-bold font-mono mt-0.5">
                  {formatMoney(totals.taxAmount, invoice.currency)}
                </div>
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-wider text-indigo-300">
                  {t.grandTotal}
                </div>
                <div className="text-sm font-extrabold font-mono text-white mt-0.5">
                  {formatMoney(totals.total, invoice.currency)}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Payment Instructions (Bank / Wise / PayPal)
                </label>
                <textarea
                  rows={3}
                  value={invoice.paymentInstructions}
                  onChange={(e) =>
                    onChangeInvoice({ ...invoice, paymentInstructions: e.target.value })
                  }
                  placeholder="Bank routing, IBAN, Wise, or Stripe link..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs text-slate-900"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Notes &amp; Terms
                </label>
                <textarea
                  rows={3}
                  value={invoice.notes}
                  onChange={(e) => onChangeInvoice({ ...invoice, notes: e.target.value })}
                  placeholder="Payment due in 14 days. Thank you!"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs text-slate-900"
                />
              </div>
            </div>
          </section>
        </div>

        {/* Right: Sticky Live Sandboxed PDF Preview */}
        <section className="xl:col-span-6 xl:sticky xl:top-20 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col min-h-[760px]">
          <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-indigo-600" />
              <span className="text-xs font-bold text-slate-800">{t.livePreviewTitle}</span>
              {usingProTemplateWhileFree && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                  <Sparkles className="w-3 h-3" /> Pro Template Preview
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={handlePrintPdf}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-[11px] font-bold hover:bg-slate-800 transition"
            >
              {usingProTemplateWhileFree ? <Lock className="w-3 h-3" /> : <Printer className="w-3 h-3" />}
              {t.printPdfBtn}
            </button>
          </div>
          <iframe
            title="Live Invoice PDF Preview"
            sandbox=""
            srcDoc={previewHtml}
            className="w-full flex-1 border-0 bg-slate-100"
          />
        </section>
      </div>
    </div>
  );
};
