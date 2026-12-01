export type CurrencyCode = 'USD' | 'EUR' | 'GBP' | 'VND' | 'CAD' | 'AUD';

export type TemplateId = 'swiss' | 'indigo' | 'classic';

export type InvoiceStatus = 'paid' | 'unpaid' | 'overdue';

export type DiscountType = 'percent' | 'fixed';

export interface LineItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
}

export interface SenderProfile {
  businessName: string;
  email: string;
  phone: string;
  address: string;
  taxId: string;
  paymentInstructions: string;
  accentColor: string;
  logoDataUrl?: string;
  hideWatermark: boolean;
}

export interface ClientRecord {
  id: string;
  name: string;
  company: string;
  email: string;
  address: string;
  taxId?: string;
  defaultCurrency?: CurrencyCode;
  createdAt: string;
}

export interface InvoiceRecord {
  id: string;
  invoiceNumber: string;
  issueDate: string; // YYYY-MM-DD
  dueDate: string; // YYYY-MM-DD
  status: InvoiceStatus;
  paidAt?: string;
  currency: CurrencyCode;
  template: TemplateId;
  clientId?: string;
  clientName: string;
  clientCompany: string;
  clientEmail: string;
  clientAddress: string;
  clientTaxId?: string;
  items: LineItem[];
  discountType: DiscountType;
  discountValue: number;
  taxRate: number; // percentage, e.g. 10 = 10%
  notes: string;
  paymentInstructions: string;
  createdAt: string;
  updatedAt: string;
}

export interface InvoiceTotals {
  subtotal: number;
  discountAmount: number;
  taxableAmount: number;
  taxAmount: number;
  total: number;
}

export interface CurrencyLedgerSummary {
  currency: CurrencyCode;
  invoiceCount: number;
  paidCount: number;
  unpaidCount: number;
  overdueCount: number;
  totalBilled: number;
  totalPaid: number;
  totalUnpaid: number;
  totalOverdue: number;
}

export interface LedgerBackupPayload {
  app: 'InvoiceSnap Local';
  version: number;
  exportedAt: string;
  sender: SenderProfile;
  clients: ClientRecord[];
  invoices: InvoiceRecord[];
}
