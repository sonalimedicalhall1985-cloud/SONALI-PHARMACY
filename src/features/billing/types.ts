import type { PatientVisitType } from '../../types';
import type { TestKitLink } from '../kits/types';

export type BillingMode = 'retail' | 'wholesale' | 'diagnostic';

export type DiscountMode = 'percent' | 'flat';

export type PaymentMethod = 'cash' | 'bkash' | 'nagad' | 'card';

export type InvoiceStatus = 'paid' | 'partial' | 'due' | 'returned' | 'cancelled';

export type PrintFormat = '58mm' | 'a5' | 'a4';

export type CatalogCategory = 'retail_product' | 'wholesale_product' | 'diagnostic_test';

export interface CatalogItemRecord {
  id: string;
  name: string;
  genericName: string;
  barcode: string;
  category: CatalogCategory;
  retailPricePaisa: number;
  wholesalePricePaisa: number;
  trackStock: boolean;
  defaultVatPercent: number;
  linkedKits?: TestKitLink[];
  isDeleted: boolean;
  createdAtIso: string;
}

export interface StockBatchRecord {
  id: string;
  itemId: string;
  batchNumber: string;
  expiryDate: string; // YYYY-MM-DD
  qtyReceived: number;
  qtyRemaining: number;
  isDeleted: boolean;
  createdAtIso: string;
}

export type BatchExpiryFlag = 'ok' | 'near_expiry' | 'expired';

export interface FefoSelectionResult {
  batch: StockBatchRecord | null;
  expiryFlag: BatchExpiryFlag;
  totalAvailableStock: number;
  exceedsBatchStock: boolean;
  exceedsTotalStock: boolean;
}

export interface BillingLineInput {
  id: string;
  qty: number;
  unitPricePaisa: number;
  discountType: DiscountMode;
  discountValue: number; // percent 0..100 OR paisa when flat
}

export interface ComputedBillingLine {
  id: string;
  qty: number;
  unitPricePaisa: number;
  lineGrossPaisa: number;
  lineDiscountPaisa: number;
  lineNetPaisa: number;
}

export interface BillingCalculationInput {
  items: ReadonlyArray<BillingLineInput>;
  invoiceDiscountType: DiscountMode;
  invoiceDiscountValue: number; // percent 0..100 OR paisa when flat
  vatPercent: number;
  paidPaisa: number;
}

export interface BillingCalculationResult {
  lines: ComputedBillingLine[];
  subtotalPaisa: number;
  lineDiscountTotalPaisa: number;
  invoiceDiscountPaisa: number;
  totalDiscountPaisa: number;
  taxableAmountPaisa: number;
  vatPaisa: number;
  grandTotalPaisa: number;
  paidPaisa: number;
  duePaisa: number;
  changePaisa: number;
}

export interface CartItem {
  lineId: string;
  itemId: string;
  name: string;
  genericName: string;
  barcode: string;
  category: CatalogCategory;
  retailPricePaisa: number;
  wholesalePricePaisa: number;
  unitPricePaisa: number;
  priceOverridden: boolean;
  qty: number;
  discountType: DiscountMode;
  discountValue: number;
  trackStock: boolean;
  batchId: string | null;
  batchNumber: string | null;
  batchExpiryDate: string | null;
  appointmentId?: string;
  appointmentDate?: string;
  patientVisitType?: PatientVisitType;
}

export interface SplitPaymentRow {
  id: string;
  method: PaymentMethod;
  amountBdtInput: string;
  reference: string;
}

export interface PaymentEntryRecord {
  id: string;
  invoiceId: string;
  amountPaisa: number;
  method: PaymentMethod;
  splitBreakdown: Array<{ method: PaymentMethod; amountPaisa: number; reference: string }>;
  collectedByEmail: string;
  collectedByRole: string;
  note: string;
  createdAtIso: string;
}

export interface InvoiceLineItem {
  lineId: string;
  itemId: string;
  name: string;
  category: CatalogCategory;
  qty: number;
  returnedQty: number;
  unitPricePaisa: number;
  discountType: DiscountMode;
  discountValue: number;
  lineDiscountPaisa: number;
  lineNetPaisa: number;
  trackStock: boolean;
  batchId: string | null;
  batchNumber: string | null;
  batchExpiryDate: string | null;
}

export interface InvoiceCustomerSnapshot {
  patientId: string; // 'walk_in' when walk-in
  patientCode: string; // 'WALK-IN' or 'SDC-1001'
  name: string;
  phone: string;
}

export interface FullInvoiceRecord {
  id: string;
  invoiceNumber: string;
  mode: BillingMode;
  patientId: string;
  patientCode: string;
  customerName: string;
  customerPhone: string;
  items: InvoiceLineItem[];
  subtotalPaisa: number;
  lineDiscountTotalPaisa: number;
  invoiceDiscountPaisa: number;
  totalDiscountPaisa: number;
  vatPercent: number;
  vatPaisa: number;
  grandTotalPaisa: number;
  paidPaisa: number;
  duePaisa: number;
  changePaisa: number;
  totalAmount: number;
  paidAmount: number;
  dueAmount: number;
  paymentMethods: PaymentMethod[];
  splitPayments: Array<{ method: PaymentMethod; amountPaisa: number; reference: string }>;
  createdDate: string; // YYYY-MM-DD
  visitDate?: string; // YYYY-MM-DD for serials
  cashBookDate?: string; // YYYY-MM-DD (visit day for serials, else createdDate)
  isAdvancePayment?: boolean;
  advanceCollectedByEmail?: string;
  createdAtIso: string;
  createdByEmail: string;
  createdByRole: string;
  status: InvoiceStatus;
  notes: string;
  isDeleted: boolean;
  pendingSync?: boolean;
}

export interface HeldBillRecord {
  id: string;
  heldAtIso: string;
  mode: BillingMode;
  customer: InvoiceCustomerSnapshot;
  cart: CartItem[];
  invoiceDiscountType: DiscountMode;
  invoiceDiscountInput: string;
  vatPercentInput: string;
  payments: SplitPaymentRow[];
  notes: string;
}

export interface OfflineInvoicePayload {
  idempotencyInvoiceId: string;
  queuedAtIso: string;
  mode: BillingMode;
  customer: InvoiceCustomerSnapshot;
  cart: CartItem[];
  invoiceDiscountType: DiscountMode;
  invoiceDiscountValue: number;
  vatPercent: number;
  paidPaisa: number;
  splitPayments: Array<{ method: PaymentMethod; amountPaisa: number; reference: string }>;
  notes: string;
  prefix: string;
  sequenceMode: 'daily' | 'sequential';
  visitDate?: string;
  cashBookDate?: string;
  previewTotals: BillingCalculationResult;
}
