import React, { useState } from 'react';
import {
  Building2,
  FilePlus2,
  Lock,
  Mail,
  MapPin,
  Plus,
  Trash2,
  UserCheck,
  Users,
} from 'lucide-react';
import { FREE_MAX_CLIENTS } from '../config';
import { CURRENCY_LIST } from '../engine/calculator';
import { ClientRecord, CurrencyCode } from '../engine/types';
import { Translations } from '../i18n';

interface ClientsTabProps {
  t: Translations;
  isPro: boolean;
  isDemoMode: boolean;
  clients: ClientRecord[];
  onSaveClient: (client: ClientRecord) => void;
  onDeleteClient: (id: string) => void;
  onCreateInvoiceForClient: (client: ClientRecord) => void;
  onOpenProModal: () => void;
}

export const ClientsTab: React.FC<ClientsTabProps> = ({
  t,
  isPro,
  isDemoMode,
  clients,
  onSaveClient,
  onDeleteClient,
  onCreateInvoiceForClient,
  onOpenProModal,
}) => {
  const [name, setName] = useState('');
  const [company, setCompany] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [taxId, setTaxId] = useState('');
  const [defaultCurrency, setDefaultCurrency] = useState<CurrencyCode>('USD');

  const atFreeCap = !isPro && !isDemoMode && clients.length >= FREE_MAX_CLIENTS;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (atFreeCap) {
      onOpenProModal();
      return;
    }
    if (!name.trim() && !company.trim()) return;
    onSaveClient({
      id: `cli_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      name: name.trim(),
      company: company.trim(),
      email: email.trim(),
      address: address.trim(),
      taxId: taxId.trim() || undefined,
      defaultCurrency,
      createdAt: new Date().toISOString(),
    });
    setName('');
    setCompany('');
    setEmail('');
    setAddress('');
    setTaxId('');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Add Client Form */}
      <section className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6">
        <div className="flex items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <UserCheck className="w-5 h-5 text-indigo-600" />
              Add Client to Local Directory
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">{t.clientsSubtitle}</p>
          </div>
          {!isPro && !isDemoMode && (
            <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 shrink-0">
              {clients.length}/{FREE_MAX_CLIENTS} Free
            </span>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Company / Organization
              </label>
              <input
                type="text"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="Acme Studio LLC"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Contact Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Jordan Lee"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Billing Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="billing@acme.io"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Default Currency
              </label>
              <select
                value={defaultCurrency}
                onChange={(e) => setDefaultCurrency(e.target.value as CurrencyCode)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                {CURRENCY_LIST.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Tax ID / VAT / MST (optional)
            </label>
            <input
              type="text"
              value={taxId}
              onChange={(e) => setTaxId(e.target.value)}
              placeholder="VAT / EIN / MST"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Billing Address
            </label>
            <textarea
              rows={2}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="123 Main St, Suite 400&#10;New York, NY 10001"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          {atFreeCap ? (
            <button
              type="button"
              onClick={onOpenProModal}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700 transition"
            >
              <Lock className="w-3.5 h-3.5" />
              Free Limit Reached ({FREE_MAX_CLIENTS} Clients) — {t.unlockProCta}
            </button>
          ) : (
            <button
              type="submit"
              disabled={!name.trim() && !company.trim()}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 disabled:opacity-40 transition"
            >
              <Plus className="w-4 h-4" />
              {t.addClientBtn}
            </button>
          )}
        </form>
      </section>

      {/* Client Cards List */}
      <section className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6">
        <div className="flex items-center justify-between gap-2 mb-4">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Users className="w-5 h-5 text-indigo-600" />
            {t.clientsTitle} ({clients.length})
          </h2>
        </div>

        {clients.length === 0 ? (
          <div className="text-center py-14 px-4 border border-dashed border-slate-200 rounded-xl bg-slate-50/70">
            <Users className="w-9 h-9 text-slate-300 mx-auto mb-2" />
            <p className="text-sm font-bold text-slate-700">No saved clients yet</p>
            <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto">
              Add your frequent clients on the left or click &quot;Load Sample Freelancer Ledger&quot; above to see an example directory.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {clients.map((client) => (
              <div
                key={client.id}
                className="rounded-xl border border-slate-200 p-4 flex flex-col justify-between gap-3 hover:border-indigo-300 transition bg-slate-50/40"
              >
                <div className="space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                        <Building2 className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                        <span>{client.company || client.name}</span>
                      </div>
                      {client.company && client.name && (
                        <p className="text-xs text-slate-600 mt-0.5">{client.name}</p>
                      )}
                    </div>
                    <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700">
                      {client.defaultCurrency || 'USD'}
                    </span>
                  </div>

                  {client.email && (
                    <p className="text-xs text-slate-500 flex items-center gap-1.5 break-all">
                      <Mail className="w-3 h-3 shrink-0" />
                      {client.email}
                    </p>
                  )}
                  {client.address && (
                    <p className="text-[11px] text-slate-500 flex items-start gap-1.5 whitespace-pre-line">
                      <MapPin className="w-3 h-3 shrink-0 mt-0.5" />
                      <span>{client.address}</span>
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200/80">
                  <button
                    type="button"
                    onClick={() => onCreateInvoiceForClient(client)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700 transition"
                  >
                    <FilePlus2 className="w-3.5 h-3.5" />
                    {t.createInvoiceForClient}
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteClient(client.id)}
                    aria-label="Delete client"
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
