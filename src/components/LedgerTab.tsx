import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  CopyPlus,
  Download,
  Edit3,
  FileSpreadsheet,
  Lock,
  Printer,
  Sparkles,
  Trash2,
  Upload,
  Wallet,
} from 'lucide-react';
import { FREE_MAX_INVOICES } from '../config';
import {
  calculateInvoiceTotals,
  formatMoney,
  getEffectiveStatus,
  summarizeLedgerByCurrency,
} from '../engine/calculator';
import { generateInvoiceHtml } from '../engine/htmlGenerator';
import {
  generateTaxReadyCsv,
  parseLedgerBackup,
  serializeLedgerBackup,
} from '../engine/ledgerExport';
import {
  ClientRecord,
  InvoiceRecord,
  InvoiceStatus,
  SenderProfile,
} from '../engine/types';
import { Translations } from '../i18n';
import { downloadTextFile, printHtmlDocument } from '../lib/print';

interface LedgerTabProps {
  t: Translations;
  isPro: boolean;
  isDemoMode: boolean;
  sender: SenderProfile;
  clients: ClientRecord[];
  invoices: InvoiceRecord[];
  onEditInvoice: (inv: InvoiceRecord) => void;
  onDuplicateInvoice: (inv: InvoiceRecord) => void;
  onTogglePaid: (id: string) => void;
  onDeleteInvoice: (id: string) => void;
  onRestoreBackup: (data: {
    sender: SenderProfile;
    clients: ClientRecord[];
    invoices: InvoiceRecord[];
  }) => void;
  onLoadSampleLedger: () => void;
  onOpenProModal: () => void;
}

export const LedgerTab: React.FC<LedgerTabProps> = ({
  t,
  isPro,
  isDemoMode,
  sender,
  clients,
  invoices,
  onEditInvoice,
  onDuplicateInvoice,
  onTogglePaid,
  onDeleteInvoice,
  onRestoreBackup,
  onLoadSampleLedger,
  onOpenProModal,
}) => {
  const restoreInputRef = useRef<HTMLInputElement>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | InvoiceStatus>('all');
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const currencySummaries = useMemo(() => summarizeLedgerByCurrency(invoices), [invoices]);

  const filteredInvoices = useMemo(() => {
    return invoices.filter((inv) => {
      if (statusFilter === 'all') return true;
      return getEffectiveStatus(inv) === statusFilter;
    });
  }, [invoices, statusFilter]);

  const handleExportCsv = () => {
    if (!isPro) {
      onOpenProModal();
      return;
    }
    const csv = generateTaxReadyCsv(invoices);
    const stamp = new Date().toISOString().slice(0, 10);
    downloadTextFile(`invoicesnap-tax-ledger-${stamp}.csv`, csv, 'text/csv;charset=utf-8');
    setFeedback({ ok: true, text: `Exported ${invoices.length} invoices to tax-ready CSV.` });
  };

  const handleExportJson = () => {
    if (!isPro) {
      onOpenProModal();
      return;
    }
    const json = serializeLedgerBackup(sender, clients, invoices);
    const stamp = new Date().toISOString().slice(0, 10);
    downloadTextFile(
      `invoicesnap-backup-${stamp}.json`,
      json,
      'application/json;charset=utf-8'
    );
    setFeedback({ ok: true, text: 'Full JSON backup downloaded locally.' });
  };

  const handleRestoreFile = (file: File) => {
    if (!isPro) {
      onOpenProModal();
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const res = parseLedgerBackup(String(reader.result || ''));
      if (!res.ok || !res.data) {
        setFeedback({ ok: false, text: res.error || 'Invalid backup file.' });
        return;
      }
      onRestoreBackup(res.data);
      setFeedback({
        ok: true,
        text: `Restored ${res.data.invoices.length} invoices & ${res.data.clients.length} clients!`,
      });
    };
    reader.readAsText(file);
  };

  const handleQuickPrint = (inv: InvoiceRecord) => {
    if (!isPro && inv.template !== 'swiss') {
      onOpenProModal();
      return;
    }
    const html = generateInvoiceHtml(inv, sender, { isPro, isDemoPreview: false });
    const res = printHtmlDocument(html);
    if (!res.ok && res.error) {
      setFeedback({ ok: false, text: res.error });
    }
  };

  const statusBadge = (status: InvoiceStatus) => {
    if (status === 'paid') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-700">
          <CheckCircle2 className="w-3 h-3" />
          {t.statusPaid}
        </span>
      );
    }
    if (status === 'overdue') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-100 text-rose-700">
          <AlertTriangle className="w-3 h-3" />
          {t.statusOverdue}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-indigo-100 text-indigo-700">
        <Clock className="w-3 h-3" />
        {t.statusUnpaid}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header + Export Controls */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <Wallet className="w-5 h-5 text-indigo-600" />
              <h2 className="text-base font-extrabold text-slate-900">{t.ledgerTitle}</h2>
              {!isPro && !isDemoMode && (
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600">
                  {invoices.length}/{FREE_MAX_INVOICES} Free Invoices
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 mt-1">{t.ledgerSubtitle}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!isDemoMode && (
              <button
                type="button"
                onClick={onLoadSampleLedger}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-50 text-amber-800 border border-amber-200 text-xs font-bold hover:bg-amber-100 transition"
              >
                <Sparkles className="w-3.5 h-3.5" />
                {t.loadSampleLedger}
              </button>
            )}
            <button
              type="button"
              disabled={invoices.length === 0}
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700 disabled:opacity-40 transition"
            >
              {!isPro ? <Lock className="w-3.5 h-3.5" /> : <FileSpreadsheet className="w-3.5 h-3.5" />}
              {t.exportCsvBtn}
            </button>
            <button
              type="button"
              onClick={handleExportJson}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50 transition"
            >
              {!isPro ? <Lock className="w-3.5 h-3.5 text-indigo-600" /> : <Download className="w-3.5 h-3.5" />}
              {t.exportJsonBtn}
            </button>
            <input
              ref={restoreInputRef}
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleRestoreFile(file);
                e.target.value = '';
              }}
            />
            <button
              type="button"
              onClick={() => {
                if (!isPro) {
                  onOpenProModal();
                } else {
                  restoreInputRef.current?.click();
                }
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50 transition"
            >
              {!isPro ? <Lock className="w-3.5 h-3.5 text-indigo-600" /> : <Upload className="w-3.5 h-3.5" />}
              {t.restoreJsonBtn}
            </button>
          </div>
        </div>

        {feedback && (
          <div
            className={`mt-4 rounded-xl px-4 py-2.5 text-xs font-medium ${
              feedback.ok
                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                : 'bg-rose-50 text-rose-800 border border-rose-200'
            }`}
          >
            {feedback.text}
          </div>
        )}

        {/* Multi-Currency Totals Cards */}
        {currencySummaries.length > 0 && (
          <div className="mt-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {currencySummaries.map((sum) => (
              <div
                key={sum.currency}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-indigo-700 bg-indigo-100 px-2.5 py-0.5 rounded-full">
                    {sum.currency} Ledger
                  </span>
                  <span className="text-xs text-slate-500 font-semibold">
                    {sum.invoiceCount} invoice{sum.invoiceCount > 1 ? 's' : ''}
                  </span>
                </div>
                <div>
                  <div className="text-[11px] text-slate-500 font-medium">Total Billed</div>
                  <div className="text-xl font-extrabold font-mono text-slate-900">
                    {formatMoney(sum.totalBilled, sum.currency)}
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-200/80 text-xs">
                  <div>
                    <div className="text-[10px] font-bold text-emerald-700 uppercase">Paid</div>
                    <div className="font-mono font-bold text-slate-800 truncate">
                      {formatMoney(sum.totalPaid, sum.currency)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] font-bold text-indigo-700 uppercase">Unpaid</div>
                    <div className="font-mono font-bold text-slate-800 truncate">
                      {formatMoney(sum.totalUnpaid, sum.currency)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] font-bold text-rose-700 uppercase">Overdue</div>
                    <div className="font-mono font-bold text-rose-700 truncate">
                      {formatMoney(sum.totalOverdue, sum.currency)}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Invoice Ledger Table */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            {(['all', 'paid', 'unpaid', 'overdue'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                  statusFilter === st
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {st === 'all'
                  ? `All (${invoices.length})`
                  : st === 'paid'
                    ? t.statusPaid
                    : st === 'unpaid'
                      ? t.statusUnpaid
                      : t.statusOverdue}
              </button>
            ))}
          </div>
        </div>

        {filteredInvoices.length === 0 ? (
          <div className="text-center py-14 px-4">
            <Wallet className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <p className="text-sm font-bold text-slate-800">
              {invoices.length === 0
                ? 'Your local invoice ledger is empty'
                : 'No invoices match this filter'}
            </p>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
              Save an invoice from Tab 1 or load our realistic 5-invoice multi-currency sample ledger to explore Paid/Overdue tracking immediately.
            </p>
            {invoices.length === 0 && (
              <button
                type="button"
                onClick={onLoadSampleLedger}
                className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700 transition"
              >
                <Sparkles className="w-4 h-4" />
                {t.loadSampleLedger}
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                  <th className="px-4 py-3">Invoice #</th>
                  <th className="px-4 py-3">Client</th>
                  <th className="px-4 py-3">Dates</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredInvoices.map((inv) => {
                  const totals = calculateInvoiceTotals(
                    inv.items,
                    inv.discountType,
                    inv.discountValue,
                    inv.taxRate,
                    inv.currency
                  );
                  const effStatus = getEffectiveStatus(inv);
                  return (
                    <tr key={inv.id} className="hover:bg-slate-50/70 transition">
                      <td className="px-4 py-3 font-mono font-bold text-slate-900 whitespace-nowrap">
                        {inv.invoiceNumber}
                        <div className="text-[10px] font-sans font-semibold text-slate-400 uppercase mt-0.5">
                          {inv.template}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-bold text-slate-900">
                          {inv.clientCompany || inv.clientName || 'Unnamed Client'}
                        </div>
                        {inv.clientEmail && (
                          <div className="text-[11px] text-slate-500">{inv.clientEmail}</div>
                        )}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-slate-600">
                        <div>Issued: {inv.issueDate}</div>
                        <div className="text-[11px] text-slate-400">Due: {inv.dueDate}</div>
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-extrabold text-slate-900 whitespace-nowrap">
                        {formatMoney(totals.total, inv.currency)}
                        <div className="text-[10px] font-sans font-semibold text-slate-400">
                          {inv.currency}
                        </div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">{statusBadge(effStatus)}</td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onTogglePaid(inv.id)}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${
                              effStatus === 'paid'
                                ? 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                            }`}
                          >
                            {effStatus === 'paid' ? t.markUnpaid : t.markPaid}
                          </button>
                          <button
                            type="button"
                            onClick={() => onEditInvoice(inv)}
                            title="Edit in Builder"
                            className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 transition"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDuplicateInvoice(inv)}
                            title="Duplicate & Auto-Increment"
                            className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 transition"
                          >
                            <CopyPlus className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleQuickPrint(inv)}
                            title="Print / Save PDF"
                            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition"
                          >
                            <Printer className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteInvoice(inv.id)}
                            title="Delete"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
