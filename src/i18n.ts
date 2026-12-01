export type Lang = 'en' | 'vi';

export interface Translations {
  tagline: string;
  privacyBadge: string;
  proActive: string;
  upgradePro: string;
  loadSampleLedger: string;
  demoModeBanner: string;
  exitDemoBtn: string;
  tabEditor: string;
  tabLedger: string;
  tabClients: string;
  printPdfBtn: string;
  downloadHtmlBtn: string;
  saveToLedgerBtn: string;
  newBlankInvoiceBtn: string;
  duplicateInvoiceBtn: string;
  savedToast: string;
  livePreviewTitle: string;
  templateLabel: string;
  tplSwiss: string;
  tplIndigo: string;
  tplClassic: string;
  senderSectionTitle: string;
  clientSectionTitle: string;
  detailsSectionTitle: string;
  itemsSectionTitle: string;
  addLineItemBtn: string;
  totalsSectionTitle: string;
  subtotal: string;
  discount: string;
  tax: string;
  grandTotal: string;
  statusPaid: string;
  statusUnpaid: string;
  statusOverdue: string;
  markPaid: string;
  markUnpaid: string;
  ledgerTitle: string;
  ledgerSubtitle: string;
  exportCsvBtn: string;
  exportJsonBtn: string;
  restoreJsonBtn: string;
  clientsTitle: string;
  clientsSubtitle: string;
  addClientBtn: string;
  createInvoiceForClient: string;
  unlockProCta: string;
  proModalTitle: string;
  proModalSubtitle: string;
  buyLifetimeBtn: string;
  activateKeyLabel: string;
  activateBtn: string;
  deactivateBtn: string;
}

export const DICT: Record<Lang, Translations> = {
  en: {
    tagline: 'Offline Freelancer Invoice PDF Generator & Local Payment Tracker',
    privacyBadge: '100% Local · 0 Bytes Uploaded',
    proActive: 'Pro Active',
    upgradePro: 'Pro $5 Early Bird',
    loadSampleLedger: 'Load Sample Freelancer Ledger',
    demoModeBanner:
      'Demo Preview Mode — Explore all 3 executive templates, multi-currency totals & Paid/Overdue tracking. Upgrade ($5 Early Bird code SNAP5) to export clean unbranded PDFs & unlimited ledger.',
    exitDemoBtn: 'Return to My Workspace',
    tabEditor: '1. Invoice Builder & PDF',
    tabLedger: '2. Payment Ledger',
    tabClients: '3. Client Directory',
    printPdfBtn: 'Print / Save PDF',
    downloadHtmlBtn: 'Download HTML',
    saveToLedgerBtn: 'Save to Ledger',
    newBlankInvoiceBtn: 'New Invoice',
    duplicateInvoiceBtn: 'Duplicate (+1)',
    savedToast: 'Invoice saved locally!',
    livePreviewTitle: 'Live Print-Ready PDF Preview',
    templateLabel: 'Invoice Template',
    tplSwiss: 'Minimalist Swiss',
    tplIndigo: 'Modern Indigo Agency',
    tplClassic: 'Classic Legal / Consulting',
    senderSectionTitle: 'Your Business & Brand',
    clientSectionTitle: 'Bill To (Client)',
    detailsSectionTitle: 'Invoice Number, Dates & Currency',
    itemsSectionTitle: 'Line Items',
    addLineItemBtn: 'Add Line Item',
    totalsSectionTitle: 'Discount, Tax & Notes',
    subtotal: 'Subtotal',
    discount: 'Discount',
    tax: 'Tax',
    grandTotal: 'Total',
    statusPaid: 'Paid',
    statusUnpaid: 'Unpaid',
    statusOverdue: 'Overdue',
    markPaid: 'Mark Paid',
    markUnpaid: 'Mark Unpaid',
    ledgerTitle: 'Local Payment Ledger & Multi-Currency Totals',
    ledgerSubtitle:
      'Track Paid, Unpaid & Overdue invoices stored privately in your browser. Export tax-ready CSV or full JSON backup anytime.',
    exportCsvBtn: 'Export Tax CSV',
    exportJsonBtn: 'JSON Backup',
    restoreJsonBtn: 'Restore JSON',
    clientsTitle: 'Saved Client Directory',
    clientsSubtitle:
      'Store frequent clients locally for 1-click autofill when creating new invoices.',
    addClientBtn: 'Save Client',
    createInvoiceForClient: 'New Invoice',
    unlockProCta: 'Unlock Pro Lifetime',
    proModalTitle: 'Upgrade to InvoiceSnap Local Pro',
    proModalSubtitle:
      'One-time impulse payment. Zero subscriptions. Zero account lock-in. 100% private forever.',
    buyLifetimeBtn: 'Get Pro Lifetime',
    activateKeyLabel: 'Already bought? Activate your Gumroad License Key',
    activateBtn: 'Activate License',
    deactivateBtn: 'Deactivate License',
  },
  vi: {
    tagline: 'Tạo Hóa Đơn PDF Đa Tiền Tệ & Sổ Theo Dõi Thanh Toán 100% Offline',
    privacyBadge: '100% Cục Bộ · 0 Byte Tải Lên',
    proActive: 'Đã Mở Pro',
    upgradePro: 'Pro $5 Ưu Đãi',
    loadSampleLedger: 'Xem Thử Sổ Mẫu Freelancer',
    demoModeBanner:
      'Chế Độ Xem Thử Demo — Trải nghiệm cả 3 mẫu hóa đơn cao cấp, tổng hợp đa tiền tệ & theo dõi Quá hạn. Nâng cấp Pro ($5 mã SNAP5) để xuất PDF sạch không watermark & lưu không giới hạn.',
    exitDemoBtn: 'Quay Lại Dữ Liệu Của Tôi',
    tabEditor: '1. Tạo Hóa Đơn & PDF',
    tabLedger: '2. Sổ Thanh Toán',
    tabClients: '3. Danh Bạ Khách Hàng',
    printPdfBtn: 'In / Lưu PDF',
    downloadHtmlBtn: 'Tải HTML',
    saveToLedgerBtn: 'Lưu Vào Sổ',
    newBlankInvoiceBtn: 'Hóa Đơn Mới',
    duplicateInvoiceBtn: 'Nhân Bản (+1)',
    savedToast: 'Đã lưu hóa đơn cục bộ!',
    livePreviewTitle: 'Xem Trước Bản In PDF Trực Tiếp',
    templateLabel: 'Mẫu Hóa Đơn',
    tplSwiss: 'Tối Giản Thụy Sĩ',
    tplIndigo: 'Agency Hiện Đại',
    tplClassic: 'Tư Vấn / Pháp Lý Cổ Điển',
    senderSectionTitle: 'Thông Tin & Thương Hiệu Của Bạn',
    clientSectionTitle: 'Khách Hàng Nhận Hóa Đơn',
    detailsSectionTitle: 'Số Hóa Đơn, Ngày & Tiền Tệ',
    itemsSectionTitle: 'Hạng Mục Dịch Vụ',
    addLineItemBtn: 'Thêm Dòng',
    totalsSectionTitle: 'Chiết Khấu, Thuế & Ghi Chú',
    subtotal: 'Tạm Tính',
    discount: 'Giảm Giá',
    tax: 'Thuế',
    grandTotal: 'Tổng Cộng',
    statusPaid: 'Đã Thanh Toán',
    statusUnpaid: 'Chưa Thanh Toán',
    statusOverdue: 'Quá Hạn',
    markPaid: 'Đánh Dấu Đã Thu',
    markUnpaid: 'Chưa Thu',
    ledgerTitle: 'Sổ Theo Dõi Thanh Toán & Tổng Hợp Đa Tiền Tệ',
    ledgerSubtitle:
      'Quản lý trạng thái Đã thu / Chưa thu / Quá hạn hoàn toàn trên máy bạn. Xuất CSV khai thuế hoặc sao lưu JSON chỉ 1 chạm.',
    exportCsvBtn: 'Xuất CSV Khai Thuế',
    exportJsonBtn: 'Sao Lưu JSON',
    restoreJsonBtn: 'Khôi Phục JSON',
    clientsTitle: 'Danh Bạ Khách Hàng Cục Bộ',
    clientsSubtitle:
      'Lưu thông tin khách hàng quen để điền tự động chỉ bằng 1 cú bấm khi xuất hóa đơn.',
    addClientBtn: 'Lưu Khách Hàng',
    createInvoiceForClient: 'Tạo Hóa Đơn',
    unlockProCta: 'Mở Khóa Pro Trọn Đời',
    proModalTitle: 'Nâng Cấp InvoiceSnap Local Pro',
    proModalSubtitle:
      'Trả 1 lần dùng mãi mãi. Không thu phí tháng. Không cần tài khoản. 100% riêng tư trên máy bạn.',
    buyLifetimeBtn: 'Mua Bản Pro Trọn Đời',
    activateKeyLabel: 'Đã mua? Nhập License Key Gumroad để kích hoạt',
    activateBtn: 'Kích Hoạt Key',
    deactivateBtn: 'Gỡ License Key',
  },
};
