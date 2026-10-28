
export interface Product {
  id: string;
  name: string;
  price: number;
  category?: string;
  type?: string; // e.g. 'Jasa', 'Barang'
  description?: string;
  isActive?: boolean;
}

export interface CartItem extends Product {
  qty: number;
  note?: string;
  discount?: number;
  people?: number; // Added for price multiplier
}

export interface QuickItem {
    id: string;
    name: string;
    price: number;
    qty: number;
    discount: number;
    people?: number; // Added for price multiplier
    category?: string;
    productId?: string;
    type?: string;
    description?: string;
    note?: string; // Catatan instruksi khusus per item
}

export interface Sale {
  id?: string;
  receiptNumber?: string; // e.g. CF-000001, FS-000002
  customerName: string;
  customerPhone?: string;
  items: CartItem[];
  subtotal: number;
  discountTotal: number;
  total: number;
  paymentMethod: string;
  amountPaid: number;
  status: 'Lunas' | 'DP' | 'Belum Lunas';
  note?: string; // Catatan transaksi
  createdAt: any; // Firestore Timestamp or Date
}

export interface CategoryReceiptCode {
  id?: string;
  categoryName: string;
  code: string; // e.g. CF, FS, LM, FR, PK, DG
  lastNumber: number; // e.g. 0
}

export interface QuickTransactionTemplate {
  id: string;
  name: string; // Nama Transaksi / Template
  items: QuickItem[];
}

export interface InventoryItem {
  id: string;
  name: string;
  category: string;
  stock: number;
  unit: string;
  minStock: number; // Threshold for low stock warning
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  email?: string;
  category?: string; // Added Category feature
}

export interface StoreConfig {
  name: string;
  address: string;
  phone: string;
  footerMessage?: string;
  receiptFont?: string;
  receiptFontSize?: number;
  receiptTitleFontSize?: number;
  logoUrl?: string;
  logoWidth?: number;
}

export interface WhatsAppHistory {
  id: string;
  phoneNumber: string;
  message: string;
  timestamp: any;
}
