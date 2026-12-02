import { Product, StoreConfig, InventoryItem, Customer } from './types';

// Provided by user request
export const FIREBASE_CONFIG = {
  apiKey: "AIzaSyAdkuyXKhNHfa9FjROXvx2tBlIIM1kLHmM",
  authDomain: "app-2-kasir.firebaseapp.com",
  projectId: "app-2-kasir",
  storageBucket: "app-2-kasir.firebasestorage.app",
  messagingSenderId: "591683206000",
  appId: "1:591683206000:web:477197bf429434037aadb5"
};

export const DEFAULT_CATALOG: Product[] = [
  { 
    id: "paket1", 
    name: "Paket Foto - 10 Foto", 
    price: 50000, 
    category: "Paket", 
    type: "Jasa", 
    description: "Sesi foto studio 30 menit, pilih 10 foto edit." 
  },
  { 
    id: "paket2", 
    name: "Paket Edit + Cetak", 
    price: 75000, 
    category: "Paket", 
    type: "Jasa", 
    description: "Sesi foto, edit 5 foto, cetak 4R 5 lembar." 
  },
  { 
    id: "cetakA4", 
    name: "Cetak 1 Lembar A4", 
    price: 10000, 
    category: "Cetak", 
    type: "Barang", 
    description: "Cetak foto ukuran A4 kertas glossy high quality." 
  },
  { 
    id: "pasfoto", 
    name: "Cetak Pas Foto (4x6)", 
    price: 15000, 
    category: "Cetak", 
    type: "Barang", 
    description: "Cetak pas foto 1 lembar (dapat 4-6 pcs tergantung ukuran)." 
  },
  { 
    id: "softcopy", 
    name: "Softcopy File (Email)", 
    price: 25000, 
    category: "Digital", 
    type: "Jasa", 
    description: "Pengiriman semua file mentah via Google Drive/Email." 
  },
  { 
    id: "frame10r", 
    name: "Bingkai 10R Minimalis", 
    price: 45000, 
    category: "Merchandise", 
    type: "Barang", 
    description: "Bingkai foto minimalis ukuran 10R warna hitam/putih." 
  },
];

export const DEFAULT_INVENTORY: InventoryItem[] = [
  { id: 'inv1', name: 'Kertas Foto Glossy A4', category: 'Kertas', stock: 150, unit: 'Lembar', minStock: 20 },
  { id: 'inv2', name: 'Tinta Epson 664 Black', category: 'Tinta', stock: 2, unit: 'Botol', minStock: 3 },
  { id: 'inv3', name: 'Tinta Epson 664 Color Set', category: 'Tinta', stock: 5, unit: 'Set', minStock: 2 },
  { id: 'inv4', name: 'Bingkai 10R Hitam', category: 'Bingkai', stock: 12, unit: 'Pcs', minStock: 5 },
  { id: 'inv5', name: 'Bingkai 4R Putih', category: 'Bingkai', stock: 4, unit: 'Pcs', minStock: 10 },
  { id: 'inv6', name: 'Kertas Stiker Glossy', category: 'Kertas', stock: 45, unit: 'Lembar', minStock: 10 },
];

export const DEFAULT_CUSTOMERS: Customer[] = [
  { id: 'cust1', name: 'Budi Santoso', phone: '081234567890', email: 'budi@example.com' },
  { id: 'cust2', name: 'Siti Aminah', phone: '085712345678', email: 'siti.aminah@example.com' },
];

export const STORE_INFO: StoreConfig = {
  name: "Studio Foto Saya",
  address: "Jl. Contoh No. 1, Jakarta",
  phone: "0812-xxxx-xxxx",
  footerMessage: "Terima kasih atas kunjungan Anda.\nSimpan struk ini sebagai bukti pembayaran.",
  logoUrl: "./logo.png",
  logoWidth: 80
};