import React, { useEffect, useState } from 'react';
import {
  FileText,
  Receipt,
  ShieldCheck,
  Sparkles,
  Users,
  Wallet,
} from 'lucide-react';
import {
  APP_NAME,
  APP_VERSION,
  FREE_MAX_CLIENTS,
  FREE_MAX_INVOICES,
} from './config';
import { getNextInvoiceNumber, incrementInvoiceNumber } from './engine/calculator';
import { buildSampleFreelancerLedger, createStarterInvoice } from './engine/sampleData';
import {
  loadClients,
  loadInvoices,
  loadSenderProfile,
  saveClients,
  saveInvoices,
  saveSenderProfile,
} from './engine/storage';
import { ClientRecord, InvoiceRecord, SenderProfile } from './engine/types';
import { DICT, Lang } from './i18n';
import { loadStoredLicense, StoredLicense } from './lib/license';
import { ClientsTab } from './components/ClientsTab';
import { InvoiceEditorTab } from './components/InvoiceEditorTab';
import { LedgerTab } from './components/LedgerTab';
import { ProModal } from './components/ProModal';

type TabKey = 'editor' | 'ledger' | 'clients';

export const App: React.FC = () => {
  const [lang, setLang] = useState<Lang>('en');
  const [activeTab, setActiveTab] = useState<TabKey>('editor');
  const [license, setLicense] = useState<StoredLicense | null>(() => loadStoredLicense());
  const [proModalOpen, setProModalOpen] = useState(false);

  // User's real localStorage-backed state
  const [userSender, setUserSender] = useState<SenderProfile>(() => loadSenderProfile());
  const [userClients, setUserClients] = useState<ClientRecord[]>(() => loadClients());
  const [userInvoices, setUserInvoices] = useState<InvoiceRecord[]>(() => loadInvoices());

  // Separate Demo Preview state so loading the Sample Freelancer Ledger never overwrites user data
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [demoSender, setDemoSender] = useState<SenderProfile>(userSender);
  const [demoClients, setDemoClients] = useState<ClientRecord[]>([]);
  const [demoInvoices, setDemoInvoices] = useState<InvoiceRecord[]>([]);

  const [currentInvoice, setCurrentInvoice] = useState<InvoiceRecord>(() => {
    const existing = loadInvoices();
    if (existing.length > 0) return existing[0];
    const sender = loadSenderProfile();
    return createStarterInvoice('INV-2026-001', sender.paymentInstructions);
  });

  useEffect(() => {
    saveSenderProfile(userSender);
  }, [userSender]);

  useEffect(() => {
    saveClients(userClients);
  }, [userClients]);

  useEffect(() => {
    saveInvoices(userInvoices);
  }, [userInvoices]);

  const t = DICT[lang];
  const isPro = Boolean(license);

  const activeSender = isDemoMode ? demoSender : userSender;
  const activeClients = isDemoMode ? demoClients : userClients;
  const activeInvoices = isDemoMode ? demoInvoices : userInvoices;

  const setActiveSender = (next: SenderProfile) => {
    if (isDemoMode) {
      setDemoSender(next);
    } else {
      setUserSender(next);
    }
  };

  const handleLoadSampleLedger = () => {
    const sample = buildSampleFreelancerLedger();
    setDemoSender(sample.sender);
    setDemoClients(sample.clients);
    setDemoInvoices(sample.invoices);
    setIsDemoMode(true);
    setCurrentInvoice(sample.invoices[0]);
    setActiveTab('ledger');
  };

  const handleExitDemo = () => {
    setIsDemoMode(false);
    if (userInvoices.length > 0) {
      setCurrentInvoice(userInvoices[0]);
    } else {
      setCurrentInvoice(
        createStarterInvoice(
          getNextInvoiceNumber(userInvoices.map((i) => i.invoiceNumber)),
          userSender.paymentInstructions
        )
      );
    }
  };

  const handleSaveToLedger = (): boolean => {
    const exists = activeInvoices.some((i) => i.id === currentInvoice.id);
    if (!isPro && !isDemoMode && !exists && activeInvoices.length >= FREE_MAX_INVOICES) {
      setProModalOpen(true);
      return false;
    }

    const stamped: InvoiceRecord = {
      ...currentInvoice,
      updatedAt: new Date().toISOString(),
    };
    const nextList = exists
      ? activeInvoices.map((i) => (i.id === stamped.id ? stamped : i))
      : [stamped, ...activeInvoices];

    if (isDemoMode) {
      setDemoInvoices(nextList);
    } else {
      setUserInvoices(nextList);
    }
    setCurrentInvoice(stamped);
    return true;
  };

  const handleNewBlankInvoice = () => {
    const nextNum = getNextInvoiceNumber(activeInvoices.map((i) => i.invoiceNumber));
    setCurrentInvoice(createStarterInvoice(nextNum, activeSender.paymentInstructions));
    setActiveTab('editor');
  };

  const handleDuplicateInvoice = (source: InvoiceRecord) => {
    if (!isPro && !isDemoMode) {
      setProModalOpen(true);
      return;
    }
    const nextNum = incrementInvoiceNumber(
      source.invoiceNumber,
      activeInvoices.map((i) => i.invoiceNumber)
    );
    const today = new Date().toISOString().slice(0, 10);
    const due = new Date(Date.now() + 14 * 86_400_000).toISOString().slice(0, 10);
    const now = new Date().toISOString();
    const cloned: InvoiceRecord = {
      ...source,
      id: `inv_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      invoiceNumber: nextNum,
      issueDate: today,
      dueDate: due,
      status: 'unpaid',
      paidAt: undefined,
      items: source.items.map((it, idx) => ({
        ...it,
        id: `li_${Date.now()}_${idx}`,
      })),
      createdAt: now,
      updatedAt: now,
    };

    if (isDemoMode) {
      setDemoInvoices([cloned, ...demoInvoices]);
    } else {
      setUserInvoices([cloned, ...userInvoices]);
    }
    setCurrentInvoice(cloned);
    setActiveTab('editor');
  };

  const handleTogglePaid = (id: string) => {
    const today = new Date().toISOString().slice(0, 10);
    const toggle = (list: InvoiceRecord[]) =>
      list.map((inv) => {
        if (inv.id !== id) return inv;
        const nextStatus = inv.status === 'paid' ? 'unpaid' : 'paid';
        return {
          ...inv,
          status: nextStatus as 'paid' | 'unpaid',
          paidAt: nextStatus === 'paid' ? today : undefined,
          updatedAt: new Date().toISOString(),
        };
      });

    if (isDemoMode) {
      setDemoInvoices((prev) => toggle(prev));
    } else {
      setUserInvoices((prev) => toggle(prev));
    }
    if (currentInvoice.id === id) {
      setCurrentInvoice((prev) => ({
        ...prev,
        status: prev.status === 'paid' ? 'unpaid' : 'paid',
        paidAt: prev.status === 'paid' ? undefined : today,
      }));
    }
  };

  const handleDeleteInvoice = (id: string) => {
    if (isDemoMode) {
      setDemoInvoices((prev) => prev.filter((i) => i.id !== id));
    } else {
      setUserInvoices((prev) => prev.filter((i) => i.id !== id));
    }
  };

  const handleSaveClient = (client: ClientRecord) => {
    if (!isPro && !isDemoMode && activeClients.length >= FREE_MAX_CLIENTS) {
      setProModalOpen(true);
      return;
    }
    if (isDemoMode) {
      setDemoClients((prev) => [client, ...prev]);
    } else {
      setUserClients((prev) => [client, ...prev]);
    }
  };

  const handleDeleteClient = (id: string) => {
    if (isDemoMode) {
      setDemoClients((prev) => prev.filter((c) => c.id !== id));
    } else {
      setUserClients((prev) => prev.filter((c) => c.id !== id));
    }
  };

  const handleCreateInvoiceForClient = (client: ClientRecord) => {
    const nextNum = getNextInvoiceNumber(activeInvoices.map((i) => i.invoiceNumber));
    const draft = createStarterInvoice(nextNum, activeSender.paymentInstructions);
    setCurrentInvoice({
      ...draft,
      clientId: client.id,
      clientName: client.name,
      clientCompany: client.company,
      clientEmail: client.email,
      clientAddress: client.address,
      clientTaxId: client.taxId,
      currency: client.defaultCurrency || 'USD',
    });
    setActiveTab('editor');
  };

  const handleRestoreBackup = (data: {
    sender: SenderProfile;
    clients: ClientRecord[];
    invoices: InvoiceRecord[];
  }) => {
    setIsDemoMode(false);
    setUserSender(data.sender);
    setUserClients(data.clients);
    setUserInvoices(data.invoices);
    if (data.invoices.length > 0) {
      setCurrentInvoice(data.invoices[0]);
    }
  };

  const tabs: Array<{ key: TabKey; label: string; icon: React.ReactNode; badge?: number }> = [
    { key: 'editor', label: t.tabEditor, icon: <FileText className="w-4 h-4" /> },
    {
      key: 'ledger',
      label: t.tabLedger,
      icon: <Wallet className="w-4 h-4" />,
      badge: activeInvoices.length,
    },
    {
      key: 'clients',
      label: t.tabClients,
      icon: <Users className="w-4 h-4" />,
      badge: activeClients.length,
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Top SaaS Header */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-sm shrink-0">
              <Receipt className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-base font-extrabold tracking-tight text-slate-900 truncate">
                  {APP_NAME}
                </h1>
                <span className="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded-md text-[10px] font-extrabold bg-slate-100 text-slate-600 border border-slate-200">
                  v{APP_VERSION.slice(0, 3)}
                </span>
                <span className="hidden md:inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  {t.privacyBadge}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 truncate hidden sm:block">
                {t.tagline}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {!isDemoMode && (
              <button
                type="button"
                onClick={handleLoadSampleLedger}
                className="hidden lg:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 text-amber-800 border border-amber-200 text-xs font-bold hover:bg-amber-100 transition"
              >
                <Sparkles className="w-3.5 h-3.5" />
                {t.loadSampleLedger}
              </button>
            )}

            {/* Bilingual EN / VI Switch */}
            <div
              className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-100 p-0.5"
              role="group"
              aria-label="Language toggle"
            >
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition ${
                  lang === 'en'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLang('vi')}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition ${
                  lang === 'vi'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                VI
              </button>
            </div>

            {/* Pro Button */}
            <button
              type="button"
              onClick={() => setProModalOpen(true)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold transition shadow-sm ${
                isPro
                  ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                  : 'bg-indigo-600 text-white hover:bg-indigo-700'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              {isPro ? t.proActive : t.upgradePro}
            </button>
          </div>
        </div>

        {/* Mobile Privacy Shield Strip */}
        <div className="md:hidden px-4 py-1.5 bg-emerald-50 border-t border-emerald-100 flex items-center justify-center gap-1.5 text-[11px] font-bold text-emerald-700">
          <ShieldCheck className="w-3.5 h-3.5" />
          {t.privacyBadge}
        </div>
      </header>

      {/* Demo Preview Banner */}
      {isDemoMode && (
        <div className="bg-amber-50 border-b border-amber-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-900">
            <span className="font-semibold flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-amber-600 shrink-0" />
              {t.demoModeBanner}
            </span>
            <div className="flex items-center gap-2">
              {!isPro && (
                <button
                  type="button"
                  onClick={() => setProModalOpen(true)}
                  className="px-3 py-1 rounded-lg bg-indigo-600 text-white font-bold hover:bg-indigo-700 transition"
                >
                  {t.unlockProCta}
                </button>
              )}
              <button
                type="button"
                onClick={handleExitDemo}
                className="px-3 py-1 rounded-lg bg-white border border-amber-300 text-amber-900 font-bold hover:bg-amber-100 transition"
              >
                {t.exitDemoBtn}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Workspace Tabs */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav
            className="flex items-center gap-1 overflow-x-auto py-2.5 no-scrollbar"
            aria-label="Workspace tabs"
          >
            {tabs.map((tab) => {
              const active = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTab(tab.key)}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition ${
                    active
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                  {typeof tab.badge === 'number' && tab.badge > 0 && (
                    <span
                      className={`px-1.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                        active
                          ? 'bg-white/20 text-white'
                          : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {tab.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {activeTab === 'editor' && (
          <InvoiceEditorTab
            t={t}
            isPro={isPro}
            isDemoMode={isDemoMode}
            invoice={currentInvoice}
            sender={activeSender}
            clients={activeClients}
            savedInvoiceCount={activeInvoices.length}
            isExistingInLedger={activeInvoices.some((i) => i.id === currentInvoice.id)}
            onChangeInvoice={setCurrentInvoice}
            onChangeSender={setActiveSender}
            onSaveToLedger={handleSaveToLedger}
            onNewBlankInvoice={handleNewBlankInvoice}
            onDuplicateInvoice={() => handleDuplicateInvoice(currentInvoice)}
            onOpenProModal={() => setProModalOpen(true)}
          />
        )}

        {activeTab === 'ledger' && (
          <LedgerTab
            t={t}
            isPro={isPro}
            isDemoMode={isDemoMode}
            sender={activeSender}
            clients={activeClients}
            invoices={activeInvoices}
            onEditInvoice={(inv) => {
              setCurrentInvoice(inv);
              setActiveTab('editor');
            }}
            onDuplicateInvoice={handleDuplicateInvoice}
            onTogglePaid={handleTogglePaid}
            onDeleteInvoice={handleDeleteInvoice}
            onRestoreBackup={handleRestoreBackup}
            onLoadSampleLedger={handleLoadSampleLedger}
            onOpenProModal={() => setProModalOpen(true)}
          />
        )}

        {activeTab === 'clients' && (
          <ClientsTab
            t={t}
            isPro={isPro}
            isDemoMode={isDemoMode}
            clients={activeClients}
            onSaveClient={handleSaveClient}
            onDeleteClient={handleDeleteClient}
            onCreateInvoiceForClient={handleCreateInvoiceForClient}
            onOpenProModal={() => setProModalOpen(true)}
          />
        )}
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 mt-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <Receipt className="w-4 h-4 text-indigo-600" />
            <span>
              <strong>{APP_NAME}</strong> — Offline-first Freelancer Invoice PDF Generator &amp; Multi-Currency Payment Tracker.
            </span>
          </div>
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
              <ShieldCheck className="w-3.5 h-3.5" /> Zero Telemetry · 100% Client-Side
            </span>
            <button
              type="button"
              onClick={() => setProModalOpen(true)}
              className="text-indigo-600 font-semibold hover:underline"
            >
              {isPro ? 'Manage Pro License' : 'Pro Lifetime ($5 Early Bird)'}
            </button>
          </div>
        </div>
      </footer>

      <ProModal
        open={proModalOpen}
        t={t}
        license={license}
        onClose={() => setProModalOpen(false)}
        onLicenseChange={setLicense}
      />
    </div>
  );
};

export default App;
