import { ClientRecord, InvoiceRecord, SenderProfile } from './types';

function offsetDaysIso(offsetDays: number): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

export function createStarterInvoice(
  invoiceNumber = 'INV-2026-001',
  paymentInstructions = ''
): InvoiceRecord {
  const now = new Date().toISOString();
  return {
    id: `inv_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    invoiceNumber,
    issueDate: offsetDaysIso(0),
    dueDate: offsetDaysIso(14),
    status: 'unpaid',
    currency: 'USD',
    template: 'swiss',
    clientName: 'Sarah Jenkins',
    clientCompany: 'Looma Labs Inc.',
    clientEmail: 'ap@loomalabs.io',
    clientAddress: '201 Congress Ave, Floor 9\nAustin, TX 78701',
    items: [
      {
        id: 'li_1',
        description: 'Frontend Architecture & Landing Page Redesign (Sprint 1)',
        quantity: 1,
        unitPrice: 2400,
      },
      {
        id: 'li_2',
        description: 'Core Web Vitals & SEO Technical Optimization (8 hrs)',
        quantity: 8,
        unitPrice: 125,
      },
    ],
    discountType: 'percent',
    discountValue: 5,
    taxRate: 8.25,
    notes: 'Payment due within 14 days. Thank you for partnering with our studio!',
    paymentInstructions,
    createdAt: now,
    updatedAt: now,
  };
}

export function buildSampleFreelancerLedger(): {
  sender: SenderProfile;
  clients: ClientRecord[];
  invoices: InvoiceRecord[];
} {
  const now = new Date().toISOString();
  const sender: SenderProfile = {
    businessName: 'Alex Rivera Design & Engineering',
    email: 'billing@alexrivera.studio',
    phone: '+1 (415) 555-0194',
    address: '548 Market St, Suite 420\nSan Francisco, CA 94104',
    taxId: 'EIN 84-3920144',
    paymentInstructions:
      'ACH / Wire: Mercury Bank · Routing 021000021 · Acct 99401283\nWise: billing@alexrivera.studio',
    accentColor: '#4f46e5',
    hideWatermark: true,
  };

  const clients: ClientRecord[] = [
    {
      id: 'cli_demo_1',
      name: 'Sarah Jenkins',
      company: 'Looma Labs Inc.',
      email: 'ap@loomalabs.io',
      address: '201 Congress Ave, Floor 9\nAustin, TX 78701',
      taxId: 'US-77-4091822',
      defaultCurrency: 'USD',
      createdAt: now,
    },
    {
      id: 'cli_demo_2',
      name: 'Lukas Weber',
      company: 'NordicPulse GmbH',
      email: 'finance@nordicpulse.de',
      address: 'Torstraße 112\n10119 Berlin, Germany',
      taxId: 'DE298410221',
      defaultCurrency: 'EUR',
      createdAt: now,
    },
    {
      id: 'cli_demo_3',
      name: 'Charlotte Evans',
      company: 'Kensington Advisory LLP',
      email: 'accounts@kensingtonadvisory.co.uk',
      address: '14 Hanover Square\nLondon W1S 1HN, UK',
      taxId: 'GB449102837',
      defaultCurrency: 'GBP',
      createdAt: now,
    },
    {
      id: 'cli_demo_4',
      name: 'Minh Nguyen',
      company: 'Saigon CloudTech JSC',
      email: 'accounting@saigoncloud.vn',
      address: '72 Le Thanh Ton, District 1\nHo Chi Minh City, Vietnam',
      taxId: 'MST 0316928411',
      defaultCurrency: 'VND',
      createdAt: now,
    },
  ];

  const invoices: InvoiceRecord[] = [
    {
      id: 'inv_demo_1',
      invoiceNumber: 'INV-2026-001',
      issueDate: offsetDaysIso(-42),
      dueDate: offsetDaysIso(-28),
      status: 'paid',
      paidAt: offsetDaysIso(-30),
      currency: 'USD',
      template: 'indigo',
      clientId: 'cli_demo_1',
      clientName: 'Sarah Jenkins',
      clientCompany: 'Looma Labs Inc.',
      clientEmail: 'ap@loomalabs.io',
      clientAddress: '201 Congress Ave, Floor 9\nAustin, TX 78701',
      clientTaxId: 'US-77-4091822',
      items: [
        {
          id: 'd1_1',
          description: 'SaaS Marketing Website Redesign (Figma + React)',
          quantity: 1,
          unitPrice: 3600,
        },
        {
          id: 'd1_2',
          description: 'Interactive ROI Calculator Component',
          quantity: 1,
          unitPrice: 850,
        },
      ],
      discountType: 'fixed',
      discountValue: 250,
      taxRate: 0,
      notes: 'Thank you for your prompt payment!',
      paymentInstructions: sender.paymentInstructions,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'inv_demo_2',
      invoiceNumber: 'INV-2026-002',
      issueDate: offsetDaysIso(-26),
      dueDate: offsetDaysIso(-12),
      status: 'overdue',
      currency: 'EUR',
      template: 'classic',
      clientId: 'cli_demo_2',
      clientName: 'Lukas Weber',
      clientCompany: 'NordicPulse GmbH',
      clientEmail: 'finance@nordicpulse.de',
      clientAddress: 'Torstraße 112\n10119 Berlin, Germany',
      clientTaxId: 'DE298410221',
      items: [
        {
          id: 'd2_1',
          description: 'Design System Token Audit & Tailwind Migration',
          quantity: 16,
          unitPrice: 115,
        },
        {
          id: 'd2_2',
          description: 'WCAG 2.1 AA Accessibility Remediation',
          quantity: 6,
          unitPrice: 115,
        },
      ],
      discountType: 'percent',
      discountValue: 0,
      taxRate: 19,
      notes: 'Reverse charge VAT note if applicable. Overdue reminder ready to send.',
      paymentInstructions: 'SEPA IBAN: BE68 5390 0754 7034 (Wise Europe)',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'inv_demo_3',
      invoiceNumber: 'INV-2026-003',
      issueDate: offsetDaysIso(-18),
      dueDate: offsetDaysIso(-4),
      status: 'paid',
      paidAt: offsetDaysIso(-6),
      currency: 'GBP',
      template: 'classic',
      clientId: 'cli_demo_3',
      clientName: 'Charlotte Evans',
      clientCompany: 'Kensington Advisory LLP',
      clientEmail: 'accounts@kensingtonadvisory.co.uk',
      clientAddress: '14 Hanover Square\nLondon W1S 1HN, UK',
      clientTaxId: 'GB449102837',
      items: [
        {
          id: 'd3_1',
          description: 'Executive Quarterly Report Web Portal (Phase 1)',
          quantity: 1,
          unitPrice: 2200,
        },
      ],
      discountType: 'percent',
      discountValue: 0,
      taxRate: 20,
      notes: 'Paid via Faster Payments. Appreciate the smooth collaboration.',
      paymentInstructions: 'UK Sort Code: 23-14-70 · Account: 48291042',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'inv_demo_4',
      invoiceNumber: 'INV-2026-004',
      issueDate: offsetDaysIso(-3),
      dueDate: offsetDaysIso(11),
      status: 'unpaid',
      currency: 'USD',
      template: 'swiss',
      clientId: 'cli_demo_1',
      clientName: 'Sarah Jenkins',
      clientCompany: 'Looma Labs Inc.',
      clientEmail: 'ap@loomalabs.io',
      clientAddress: '201 Congress Ave, Floor 9\nAustin, TX 78701',
      clientTaxId: 'US-77-4091822',
      items: [
        {
          id: 'd4_1',
          description: 'Monthly Retainer — Product Design & Frontend Velocity',
          quantity: 1,
          unitPrice: 2800,
        },
        {
          id: 'd4_2',
          description: 'Analytics Dashboard Dark Mode Polish',
          quantity: 4,
          unitPrice: 130,
        },
      ],
      discountType: 'percent',
      discountValue: 5,
      taxRate: 0,
      notes: 'Net-14 terms. Happy to walk through deliverables on Friday sync.',
      paymentInstructions: sender.paymentInstructions,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'inv_demo_5',
      invoiceNumber: 'INV-2026-005',
      issueDate: offsetDaysIso(-10),
      dueDate: offsetDaysIso(4),
      status: 'paid',
      paidAt: offsetDaysIso(-2),
      currency: 'VND',
      template: 'indigo',
      clientId: 'cli_demo_4',
      clientName: 'Minh Nguyen',
      clientCompany: 'Saigon CloudTech JSC',
      clientEmail: 'accounting@saigoncloud.vn',
      clientAddress: '72 Le Thanh Ton, District 1\nHo Chi Minh City, Vietnam',
      clientTaxId: 'MST 0316928411',
      items: [
        {
          id: 'd5_1',
          description: 'Tư vấn tối ưu hiệu năng React & SEO kỹ thuật',
          quantity: 1,
          unitPrice: 18500000,
        },
        {
          id: 'd5_2',
          description: 'Đào tạo team Frontend (1 buổi Workshop)',
          quantity: 1,
          unitPrice: 4500000,
        },
      ],
      discountType: 'fixed',
      discountValue: 0,
      taxRate: 8,
      notes: 'Đã nhận thanh toán chuyển khoản Vietcombank. Cảm ơn quý công ty!',
      paymentInstructions: 'Vietcombank CN TP.HCM · STK: 0071001234567 · Chủ TK: ALEX RIVERA',
      createdAt: now,
      updatedAt: now,
    },
  ];

  return { sender, clients, invoices };
}
