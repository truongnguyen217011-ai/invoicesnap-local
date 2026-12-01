import React, { useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  KeyRound,
  LockOpen,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import {
  EARLY_BIRD_CODE,
  EARLY_BIRD_PRICE_LABEL,
  GUMROAD_CHECKOUT_URL,
  PRO_PRICE_LABEL,
} from '../config';
import {
  clearStoredLicense,
  setDevProPreview,
  StoredLicense,
  verifyGumroadLicenseKey,
} from '../lib/license';
import { Translations } from '../i18n';

interface ProModalProps {
  open: boolean;
  t: Translations;
  license: StoredLicense | null;
  onClose: () => void;
  onLicenseChange: (license: StoredLicense | null) => void;
}

export const ProModal: React.FC<ProModalProps> = ({
  open,
  t,
  license,
  onClose,
  onLicenseChange,
}) => {
  const [keyInput, setKeyInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  if (!open) return null;

  const isPro = Boolean(license);

  const handleActivate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setFeedback(null);
    const outcome = await verifyGumroadLicenseKey(keyInput);
    setLoading(false);
    setFeedback({ ok: outcome.ok, text: outcome.message });
    if (outcome.ok && outcome.license) {
      onLicenseChange(outcome.license);
      setKeyInput('');
    }
  };

  const handleDeactivate = () => {
    clearStoredLicense();
    onLicenseChange(null);
    setFeedback({ ok: true, text: 'License removed from this browser.' });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pro-modal-title"
    >
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-lg w-full overflow-hidden">
        <div className="bg-gradient-to-br from-slate-900 to-indigo-950 text-white p-6 relative">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-300 hover:bg-white/10 hover:text-white transition"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-200 text-[11px] font-bold mb-3">
            <Sparkles className="w-3.5 h-3.5" />
            Early Bird {EARLY_BIRD_PRICE_LABEL} with code {EARLY_BIRD_CODE} (Reg. {PRO_PRICE_LABEL})
          </div>
          <h2 id="pro-modal-title" className="text-xl font-extrabold tracking-tight">
            {t.proModalTitle}
          </h2>
          <p className="text-xs text-slate-300 mt-1">{t.proModalSubtitle}</p>
        </div>

        <div className="p-6 space-y-5">
          <ul className="space-y-2.5 text-xs text-slate-700">
            {[
              'Remove "Created with InvoiceSnap Local" Footer Watermark + Upload Custom Logo & Brand Color',
              'Unlock All 3 Executive PDF Templates (Minimalist Swiss, Modern Indigo Agency, Classic Legal/Consulting)',
              'Unlimited Saved Clients & Invoices in Local Ledger (Paid / Unpaid / Overdue + 1-Click Duplicate & Auto-Increment)',
              '1-Click Tax-Ready CSV Export & Full JSON Backup / Restore',
              '100% Offline Forever — pay once, zero monthly SaaS billing, zero data uploaded',
            ].map((item, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
          </ul>

          {isPro && license ? (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-emerald-800 font-bold text-sm">
                  <LockOpen className="w-4 h-4" />
                  Pro License Active
                </div>
                <span className="font-mono text-xs bg-white px-2 py-0.5 rounded border border-emerald-200 text-emerald-700">
                  {license.licenseKeyMasked}
                </span>
              </div>
              {license.email && (
                <p className="text-xs text-emerald-700">Licensed to: {license.email}</p>
              )}
              <button
                type="button"
                onClick={handleDeactivate}
                className="text-xs font-semibold text-rose-600 hover:underline pt-1"
              >
                {t.deactivateBtn}
              </button>
            </div>
          ) : (
            <>
              <a
                href={GUMROAD_CHECKOUT_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-indigo-600 text-white text-sm font-extrabold shadow-sm hover:bg-indigo-700 transition"
              >
                {t.buyLifetimeBtn} — {EARLY_BIRD_PRICE_LABEL} Early Bird ({PRO_PRICE_LABEL} Reg.)
                <ExternalLink className="w-4 h-4" />
              </a>

              <form onSubmit={handleActivate} className="pt-4 border-t border-slate-100 space-y-2.5">
                <label className="block text-xs font-bold text-slate-700 flex items-center gap-1.5">
                  <KeyRound className="w-3.5 h-3.5 text-indigo-600" />
                  {t.activateKeyLabel}
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={keyInput}
                    onChange={(e) => setKeyInput(e.target.value)}
                    placeholder="XXXXXXXX-XXXXXXXX-XXXXXXXX-XXXXXXXX"
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                  <button
                    type="submit"
                    disabled={loading}
                    className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 disabled:opacity-50 transition"
                  >
                    {loading ? 'Verifying…' : t.activateBtn}
                  </button>
                </div>
                <p className="text-[11px] text-slate-400 flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  Only your license key is sent to Gumroad to verify. Zero invoice or client data ever leaves your browser.
                </p>
              </form>
            </>
          )}

          {feedback && (
            <div
              className={`rounded-xl p-3 text-xs font-medium ${
                feedback.ok
                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                  : 'bg-rose-50 text-rose-800 border border-rose-200'
              }`}
            >
              {feedback.text}
            </div>
          )}

          {import.meta.env.DEV && (
            <div className="pt-3 border-t border-dashed border-slate-200 flex items-center justify-between text-[11px] text-slate-500">
              <span>Local Dev Mode Helper (hidden in prod build)</span>
              <button
                type="button"
                onClick={() => {
                  const next = setDevProPreview(!isPro);
                  onLicenseChange(next);
                }}
                className="px-2.5 py-1 rounded bg-slate-100 hover:bg-slate-200 font-semibold text-slate-700"
              >
                {isPro ? 'Disable Dev Pro' : 'Enable Dev Pro'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
