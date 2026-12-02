import React, { useState, useEffect } from 'react';
import { Sale, Product, QuickItem, Customer, QuickTransactionTemplate, StoreConfig, CategoryReceiptCode } from '../types';
import { formatRupiah } from '../utils/formatter';
import { STORE_INFO } from '../constants';
import { getReceiptContent, getReceiptStyles, printReceipt, downloadReceiptAsJpg, exportReceiptJpgFile, launchPrintApp, getReceiptFilename } from '../utils/printer';
import { getFallbackCategoryCode } from '../services/firebaseService';
import TemplateDropdown from './TemplateDropdown';
import CategoryDropdown from './CategoryDropdown';
import CategoryManagementModal from './CategoryManagementModal';
import BluetoothPrintModal from './BluetoothPrintModal';

interface DashboardItemRowProps {
  item: QuickItem;
  onUpdate: (id: string, updates: Partial<QuickItem>) => void;
  onRemove: (id: string) => void;
}

const DashboardItemRow: React.FC<DashboardItemRowProps> = ({ item, onUpdate, onRemove }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [localName, setLocalName] = useState<string>(item.name ?? '');
  const [localQty, setLocalQty] = useState<string>(String(item.qty ?? 1));
  const [localPeople, setLocalPeople] = useState<string>(String(item.people ?? 1));
  const [localPrice, setLocalPrice] = useState<string>(String(item.price ?? 0));
  const [localDiscount, setLocalDiscount] = useState<string>(String(item.discount ?? 0));

  useEffect(() => {
    setLocalName(item.name ?? '');
  }, [item.name]);

  useEffect(() => {
    setLocalQty(String(item.qty ?? 1));
  }, [item.qty]);

  useEffect(() => {
    setLocalPeople(String(item.people ?? 1));
  }, [item.people]);

  useEffect(() => {
    setLocalPrice(String(item.price ?? 0));
  }, [item.price]);

  useEffect(() => {
    setLocalDiscount(String(item.discount ?? 0));
  }, [item.discount]);

  const handleSaveEdit = () => {
    const qty = Math.max(1, parseInt(localQty.replace(/\D/g, ''), 10) || 1);
    const people = Math.max(1, parseInt(localPeople.replace(/\D/g, ''), 10) || 1);
    const price = Math.max(0, parseInt(localPrice.replace(/\D/g, ''), 10) || 0);
    const discount = Math.max(0, parseInt(localDiscount.replace(/\D/g, ''), 10) || 0);
    const name = localName.trim() || item.name;
    onUpdate(item.id, { name, qty, people, price, discount });
    setLocalName(name);
    setLocalQty(String(qty));
    setLocalPeople(String(people));
    setLocalPrice(String(price));
    setLocalDiscount(String(discount));
    setIsEditing(false);
  };

  const handleCancelEdit = () => {
    setLocalName(item.name ?? '');
    setLocalQty(String(item.qty ?? 1));
    setLocalPeople(String(item.people ?? 1));
    setLocalPrice(String(item.price ?? 0));
    setLocalDiscount(String(item.discount ?? 0));
    setIsEditing(false);
  };

  const qtyNum = Math.max(0, parseInt(localQty.replace(/\D/g, ''), 10) || 0);
  const peopleNum = Math.max(0, parseInt(localPeople.replace(/\D/g, ''), 10) || 0);
  const priceNum = Math.max(0, parseInt(localPrice.replace(/\D/g, ''), 10) || 0);
  const discountNum = Math.max(0, parseInt(localDiscount.replace(/\D/g, ''), 10) || 0);
  const totalItem = Math.max(0, (qtyNum * peopleNum * priceNum) - discountNum);

  if (isEditing) {
    return (
      <tr className="bg-blue-50/60 transition-colors">
        <td className="px-3 py-2.5 min-w-[180px] align-top">
          <input
            type="text"
            value={localName}
            onChange={(e) => setLocalName(e.target.value)}
            className="w-full min-w-[150px] border border-blue-300 bg-white rounded-lg px-2.5 py-1.5 text-xs font-bold text-gray-800 focus:ring-2 focus:ring-blue-500 outline-none min-h-[36px]"
            placeholder="Nama produk / layanan"
          />
          {item.category && item.category !== item.name && (
            <span className="text-[10px] text-gray-500 font-medium block mt-1">{item.category}</span>
          )}
        </td>
        <td className="px-2 py-2.5 min-w-[115px] text-right align-top">
          <input
            type="number"
            min="0"
            value={localPrice}
            onChange={(e) => setLocalPrice(e.target.value)}
            className="w-full min-w-[95px] border border-blue-300 bg-white rounded-lg px-2 py-1.5 text-right font-bold text-xs text-gray-800 focus:ring-2 focus:ring-blue-500 outline-none min-h-[36px]"
            title="Harga (Rp)"
          />
        </td>
        <td className="px-2 py-2.5 min-w-[74px] text-center align-top">
          <input
            type="number"
            min="1"
            value={localQty}
            onChange={(e) => setLocalQty(e.target.value)}
            className="w-full min-w-[56px] border border-blue-300 bg-white rounded-lg px-1.5 py-1.5 text-center font-bold text-xs text-gray-800 focus:ring-2 focus:ring-blue-500 outline-none min-h-[36px]"
            title="Jumlah (Set)"
          />
        </td>
        <td className="px-2 py-2.5 min-w-[74px] text-center align-top">
          <input
            type="number"
            min="1"
            value={localPeople}
            onChange={(e) => setLocalPeople(e.target.value)}
            className="w-full min-w-[56px] border border-blue-300 bg-white rounded-lg px-1.5 py-1.5 text-center font-bold text-xs text-gray-800 focus:ring-2 focus:ring-blue-500 outline-none min-h-[36px]"
            title="Orang (Jumlah)"
          />
        </td>
        <td className="px-2 py-2.5 min-w-[105px] text-right align-top">
          <input
            type="number"
            min="0"
            value={localDiscount}
            onChange={(e) => setLocalDiscount(e.target.value)}
            className="w-full min-w-[85px] border border-blue-300 bg-white rounded-lg px-2 py-1.5 text-right font-bold text-xs text-gray-800 focus:ring-2 focus:ring-blue-500 outline-none min-h-[36px]"
            title="Diskon (Rp)"
          />
        </td>
        <td className="px-3 py-2.5 min-w-[110px] text-right font-bold text-blue-700 text-xs whitespace-nowrap align-middle">
          {formatRupiah(totalItem)}
        </td>
        <td className="px-2.5 py-2.5 min-w-[140px] text-center whitespace-nowrap align-middle">
          <div className="inline-flex items-center justify-center gap-1.5">
            <button
              type="button"
              onClick={handleSaveEdit}
              className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-1.5 rounded-lg text-[11px] font-bold transition-colors min-h-[34px]"
              title="Simpan perubahan"
            >
              Simpan
            </button>
            <button
              type="button"
              onClick={handleCancelEdit}
              className="bg-white hover:bg-gray-100 text-gray-700 border border-gray-300 px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-colors min-h-[34px]"
              title="Batal edit"
            >
              Batal
            </button>
          </div>
        </td>
      </tr>
    );
  }

  return (
    <tr className="hover:bg-blue-50/30 transition-colors">
      {/* 1. Produk / Layanan */}
      <td className="px-3 py-3 min-w-[180px] font-medium text-gray-800 text-xs align-middle">
        <div className="flex flex-col gap-0.5">
          <span className="font-bold text-gray-900 leading-snug">{item.name}</span>
          {item.category && item.category !== item.name && (
            <span className="text-[10px] text-gray-400 font-medium leading-tight">{item.category}</span>
          )}
        </div>
      </td>

      {/* 2. Harga */}
      <td className="px-2.5 py-3 min-w-[110px] text-right font-semibold text-gray-700 text-xs whitespace-nowrap align-middle tabular-nums">
        {formatRupiah(priceNum)}
      </td>

      {/* 3. Jumlah Set */}
      <td className="px-2 py-3 min-w-[68px] text-center font-semibold text-gray-700 text-xs whitespace-nowrap align-middle tabular-nums">
        {qtyNum} set
      </td>

      {/* 4. Orang */}
      <td className="px-2 py-3 min-w-[68px] text-center font-semibold text-gray-700 text-xs whitespace-nowrap align-middle tabular-nums">
        {peopleNum} org
      </td>

      {/* 5. Diskon */}
      <td className="px-2.5 py-3 min-w-[95px] text-right text-xs whitespace-nowrap align-middle tabular-nums">
        {discountNum > 0 ? (
          <span className="text-red-600 font-semibold">-{formatRupiah(discountNum)}</span>
        ) : (
          <span className="text-gray-400">-</span>
        )}
      </td>

      {/* 6. Subtotal */}
      <td className="px-3 py-3 min-w-[110px] text-right font-bold text-gray-900 text-xs sm:text-sm whitespace-nowrap align-middle tabular-nums">
        {formatRupiah(totalItem)}
      </td>

      {/* 7. Aksi: Edit & Hapus */}
      <td className="px-2.5 py-3 min-w-[140px] text-center whitespace-nowrap align-middle">
        <div className="inline-flex items-center justify-center gap-1.5">
          <button
            type="button"
            onClick={() => setIsEditing(true)}
            className="text-blue-600 hover:text-blue-800 bg-blue-50 hover:bg-blue-100 px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-colors min-h-[34px] inline-flex items-center gap-1"
            title="Edit Item"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
            </svg>
            <span>Edit</span>
          </button>
          <button
            type="button"
            onClick={() => onRemove(item.id)}
            className="text-red-500 hover:text-red-700 bg-red-50 hover:bg-red-100 px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-colors min-h-[34px] inline-flex items-center gap-1"
            title="Hapus Item"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
            <span>Hapus</span>
          </button>
        </div>
      </td>
    </tr>
  );
};

const DashboardItemMobileCard: React.FC<DashboardItemRowProps> = ({ item, onUpdate, onRemove }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [localName, setLocalName] = useState<string>(item.name ?? '');
  const [localQty, setLocalQty] = useState<string>(String(item.qty ?? 1));
  const [localPeople, setLocalPeople] = useState<string>(String(item.people ?? 1));
  const [localPrice, setLocalPrice] = useState<string>(String(item.price ?? 0));
  const [localDiscount, setLocalDiscount] = useState<string>(String(item.discount ?? 0));

  useEffect(() => {
    setLocalName(item.name ?? '');
  }, [item.name]);

  useEffect(() => {
    setLocalQty(String(item.qty ?? 1));
  }, [item.qty]);

  useEffect(() => {
    setLocalPeople(String(item.people ?? 1));
  }, [item.people]);

  useEffect(() => {
    setLocalPrice(String(item.price ?? 0));
  }, [item.price]);

  useEffect(() => {
    setLocalDiscount(String(item.discount ?? 0));
  }, [item.discount]);

  const handleSaveEdit = () => {
    const qty = Math.max(1, parseInt(localQty.replace(/\D/g, ''), 10) || 1);
    const people = Math.max(1, parseInt(localPeople.replace(/\D/g, ''), 10) || 1);
    const price = Math.max(0, parseInt(localPrice.replace(/\D/g, ''), 10) || 0);
    const discount = Math.max(0, parseInt(localDiscount.replace(/\D/g, ''), 10) || 0);
    const name = localName.trim() || item.name;
    onUpdate(item.id, { name, qty, people, price, discount });
    setLocalName(name);
    setLocalQty(String(qty));
    setLocalPeople(String(people));
    setLocalPrice(String(price));
    setLocalDiscount(String(discount));
    setIsEditing(false);
  };

  const handleCancelEdit = () => {
    setLocalName(item.name ?? '');
    setLocalQty(String(item.qty ?? 1));
    setLocalPeople(String(item.people ?? 1));
    setLocalPrice(String(item.price ?? 0));
    setLocalDiscount(String(item.discount ?? 0));
    setIsEditing(false);
  };

  const qtyNum = Math.max(0, parseInt(localQty.replace(/\D/g, ''), 10) || 0);
  const peopleNum = Math.max(0, parseInt(localPeople.replace(/\D/g, ''), 10) || 0);
  const priceNum = Math.max(0, parseInt(localPrice.replace(/\D/g, ''), 10) || 0);
  const discountNum = Math.max(0, parseInt(localDiscount.replace(/\D/g, ''), 10) || 0);
  const totalItem = Math.max(0, (qtyNum * peopleNum * priceNum) - discountNum);

  if (isEditing) {
    return (
      <div className="bg-blue-50/60 p-3 rounded-xl border border-blue-200 space-y-2.5">
        <div>
          <label className="block text-[10px] font-bold text-gray-600 mb-1 uppercase">Nama Produk / Layanan</label>
          <input
            type="text"
            value={localName}
            onChange={(e) => setLocalName(e.target.value)}
            className="w-full border border-blue-300 bg-white rounded-lg px-2.5 py-2 text-xs font-bold text-gray-800 min-h-[38px] outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-[10px] font-bold text-gray-600 mb-1 uppercase">Harga (Rp)</label>
            <input
              type="number"
              min="0"
              value={localPrice}
              onChange={(e) => setLocalPrice(e.target.value)}
              className="w-full border border-blue-300 bg-white rounded-lg px-2 py-1.5 text-right font-bold text-xs text-gray-800 min-h-[38px] outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-gray-600 mb-1 uppercase">Diskon (Rp)</label>
            <input
              type="number"
              min="0"
              value={localDiscount}
              onChange={(e) => setLocalDiscount(e.target.value)}
              className="w-full border border-blue-300 bg-white rounded-lg px-2 py-1.5 text-right font-bold text-xs text-gray-800 min-h-[38px] outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-gray-600 mb-1 uppercase">Jumlah (Set)</label>
            <input
              type="number"
              min="1"
              value={localQty}
              onChange={(e) => setLocalQty(e.target.value)}
              className="w-full border border-blue-300 bg-white rounded-lg px-2 py-1.5 text-center font-bold text-xs text-gray-800 min-h-[38px] outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-gray-600 mb-1 uppercase">Orang (Jumlah)</label>
            <input
              type="number"
              min="1"
              value={localPeople}
              onChange={(e) => setLocalPeople(e.target.value)}
              className="w-full border border-blue-300 bg-white rounded-lg px-2 py-1.5 text-center font-bold text-xs text-gray-800 min-h-[38px] outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>
        <div className="flex items-center justify-between pt-2 border-t border-blue-200 gap-2">
          <span className="text-xs font-bold text-blue-800">Subtotal: {formatRupiah(totalItem)}</span>
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={handleCancelEdit}
              className="px-3 py-1.5 bg-white border border-gray-300 text-gray-600 rounded-lg text-xs font-bold min-h-[36px]"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={handleSaveEdit}
              className="px-3.5 py-1.5 bg-blue-600 text-white rounded-lg text-xs font-bold min-h-[36px]"
            >
              Simpan
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white p-3 rounded-xl border border-gray-200 shadow-2xs space-y-2">
      {/* Header: Produk / Layanan + Edit & Hapus */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0 pr-1">
          <span className="font-bold text-sm text-gray-900 break-words block">{item.name}</span>
          {item.category && item.category !== item.name && (
            <span className="text-[11px] text-gray-400 font-medium block">{item.category}</span>
          )}
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setIsEditing(true)}
            className="text-blue-600 bg-blue-50 hover:bg-blue-100 px-2.5 py-1.5 rounded-lg text-xs font-bold transition-colors min-h-[34px] flex items-center gap-1"
            title="Edit Item"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
            </svg>
            <span>Edit</span>
          </button>
          <button
            type="button"
            onClick={() => onRemove(item.id)}
            className="text-red-600 bg-red-50 hover:bg-red-100 p-2 rounded-lg text-xs font-bold transition-colors min-w-[34px] min-h-[34px] flex items-center justify-center"
            title="Hapus Item"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          </button>
        </div>
      </div>

      {/* Readable Details Grid */}
      <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs bg-gray-50 p-2.5 rounded-lg border border-gray-100">
        <div className="flex justify-between">
          <span className="text-gray-500">Harga:</span>
          <span className="font-semibold text-gray-800">{formatRupiah(priceNum)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-500">Jumlah Set:</span>
          <span className="font-semibold text-gray-800">{qtyNum} set</span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-500">Orang:</span>
          <span className="font-semibold text-gray-800">{peopleNum} org</span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-500">Diskon:</span>
          <span className={`font-semibold ${discountNum > 0 ? 'text-red-600' : 'text-gray-400'}`}>
            {discountNum > 0 ? `-${formatRupiah(discountNum)}` : '-'}
          </span>
        </div>
      </div>

      {/* Footer: Subtotal */}
      <div className="flex justify-between items-center pt-1">
        <span className="text-[11px] font-bold text-gray-500 uppercase">Subtotal</span>
        <span className="text-sm font-bold text-blue-700">{formatRupiah(totalItem)}</span>
      </div>
    </div>
  );
};

const APP_OPTIONS = [
  {
    id: 'rawbt',
    name: 'RawBT Print Service (Bluetooth Thermal)',
    description: 'Aplikasi resmi Android untuk cetak struk POS thermal 58mm / 80mm via Bluetooth (ru.a402d.rawbtprinter).',
    packageName: 'ru.a402d.rawbtprinter',
  },
  {
    id: 'system_print_chooser',
    name: 'Pilih Aplikasi Cetak Lain / Lembar Sistem (Android Chooser)',
    description: 'Buka lembar sistem untuk memilih aplikasi printer thermal lain yang terpasang pada perangkat Anda.',
    packageName: '',
  },
  {
    id: 'native_gallery',
    name: 'Simpan ke Galeri / Album Perangkat',
    description: 'Simpan file gambar nota ke album foto perangkat untuk dibuka atau dibagikan manual.',
    packageName: 'gallery',
  },
];

interface DashboardProps {
  sales: Sale[];
  products: Product[];
  customers: Customer[];
  quickTemplates: QuickTransactionTemplate[];
  storeConfig?: StoreConfig;
  categoryCodes?: CategoryReceiptCode[];
  onNavigateToPos: () => void;
  onQuickSale: (data: { customerName: string; customerPhone?: string; items: QuickItem[]; note?: string }) => Promise<Sale | null>;
  onSaveTemplate: (template: QuickTransactionTemplate) => Promise<void>;
  onDeleteTemplate: (id: string) => Promise<void>;
  onAddCustomer?: (customer: Customer) => Promise<void> | void;
  onSaveCategoryCode?: (codeConfig: CategoryReceiptCode) => Promise<void>;
  onDeleteCategoryCode?: (code: string) => Promise<void>;
  onAddProduct?: (product: Product) => Promise<void> | void;
  onUpdateProduct?: (product: Product) => Promise<void> | void;
  onDeleteProduct?: (id: string) => Promise<void> | void;
  onPrintReceipt?: (sale: Sale) => void;
  onDownloadJpg?: (sale: Sale) => void;
  onOpenWA?: (phone: string) => void;
  isProcessing?: boolean;
}

const Dashboard: React.FC<DashboardProps> = ({ 
  sales, 
  products, 
  customers, 
  quickTemplates, 
  storeConfig, 
  categoryCodes = [],
  onNavigateToPos, 
  onQuickSale, 
  onSaveTemplate, 
  onDeleteTemplate, 
  onAddCustomer, 
  onSaveCategoryCode,
  onDeleteCategoryCode,
  onAddProduct,
  onUpdateProduct,
  onDeleteProduct,
  onPrintReceipt, 
  onDownloadJpg, 
  onOpenWA, 
  isProcessing = false 
}) => {
  // Calculate Stats
  const totalRevenue = sales.reduce((acc, curr) => acc + curr.subtotal, 0);
  const totalCustomers = new Set(sales.map(s => s.customerName?.toLowerCase().trim())).size;
  const today = new Date().toDateString();
  const activeJobs = sales.filter(s => {
      const d = s.createdAt?.toDate ? s.createdAt.toDate() : new Date(s.createdAt);
      return d.toDateString() === today;
  }).length;

  // Quick Input State
  const [isQuickModalOpen, setIsQuickModalOpen] = useState(false);
  const [printReceiptSale, setPrintReceiptSale] = useState<Sale | null>(null);
  const [isBluetoothModalOpen, setIsBluetoothModalOpen] = useState(false);
  const [bluetoothTargetSale, setBluetoothTargetSale] = useState<Sale | null>(null);
  const [qName, setQName] = useState('');
  const [qPhone, setQPhone] = useState('');
  const [showNamePrompt, setShowNamePrompt] = useState(false);
  const nameInputRef = React.useRef<HTMLInputElement>(null);
  const [isCustomerNamePopupOpen, setIsCustomerNamePopupOpen] = useState(false);
  const [popupCustomerName, setPopupCustomerName] = useState('');
  const [popupCustomerPhone, setPopupCustomerPhone] = useState('');
  const [popupNameError, setPopupNameError] = useState('');

  // Download JPG & Open With App State
  const [isDownloadingJpg, setIsDownloadingJpg] = useState(false);
  const [downloadFeedback, setDownloadFeedback] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  const [isExportingJpg, setIsExportingJpg] = useState(false);
  const [isOpenWithModalOpen, setIsOpenWithModalOpen] = useState(false);
  const [exportedJpgData, setExportedJpgData] = useState<{ file: File; filename: string; dataUrl: string; blob: Blob } | null>(null);
  const [selectedAppId, setSelectedAppId] = useState<string>('rawbt');
  const [alwaysUseApp, setAlwaysUseApp] = useState<boolean>(true);
  const [savedDefaultApp, setSavedDefaultApp] = useState<string | null>(() => localStorage.getItem('default_jpg_viewer_app'));
  
  // Template State
  const [templateName, setTemplateName] = useState('');
  const [showSaveTemplate, setShowSaveTemplate] = useState(false);
  const [isEditingTemplate, setIsEditingTemplate] = useState(false);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string | null>(null);
  const [transactionNote, setTransactionNote] = useState<string>('');

  // Category & Subcategory State for Quick Transaction
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [customCategoryName, setCustomCategoryName] = useState<string>('');
  const [isCustomCategoryOpen, setIsCustomCategoryOpen] = useState<boolean>(false);

  // Customer Autocomplete State
  const [filteredCustomers, setFilteredCustomers] = useState<Customer[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  // Item Form State
  const [qService, setQService] = useState('');
  const [qPrice, setQPrice] = useState('');
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);
  const [selectedProductMeta, setSelectedProductMeta] = useState<{ type?: string; description?: string } | null>(null);
  const [qQty, setQQty] = useState('1');
  const [qPeople, setQPeople] = useState('1'); // Item-level people count
  const [qDiscount, setQDiscount] = useState('');
  
  // Global Multiplier State
  const [trxPeopleCount, setTrxPeopleCount] = useState('1');
  
  // List of items in the current quick transaction
  const [qItems, setQItems] = useState<QuickItem[]>([]);

  // Collapsible Form Section state (defaults to open/ready when modal opens)
  const [isInputSectionOpen, setIsInputSectionOpen] = useState(true);
  const [itemAddedFeedback, setItemAddedFeedback] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  // Saved custom categories with localStorage persistence
  const [savedCustomCategories, setSavedCustomCategories] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('studio_custom_saved_categories');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  // Category creation timestamps for sorting
  const [categoryTimestamps, setCategoryTimestamps] = useState<Record<string, number>>(() => {
    try {
      const raw = localStorage.getItem('studio_category_created_at');
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });

  // Track permanently deleted categories to prevent hardcoded defaults from reappearing
  const [deletedCategories, setDeletedCategories] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('studio_deleted_categories');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  // Available categories derived from products, categoryCodes (Firestore), and savedCustomCategories (localStorage)
  const availableCategories = React.useMemo(() => {
    const defaultCats = [
      'Paket',
      'Jasa',
      'Cetak',
      'Cetak Pas Foto',
      'Cetak Size R',
      'Foto Studio',
      'Figura',
      'Digital',
      'Merchandise',
      'Lainnya'
    ];
    const fromProducts = products.map(p => p.category?.trim()).filter(Boolean) as string[];
    const fromCodes = (categoryCodes || []).map(c => c.categoryName?.trim()).filter(Boolean) as string[];
    const fromCustom = savedCustomCategories.map(c => c.trim()).filter(Boolean);

    const combined: string[] = [];
    [...fromProducts, ...fromCodes, ...fromCustom, ...defaultCats].forEach(cat => {
      const trimmedCat = cat?.trim();
      if (!trimmedCat) return;
      const isDeleted = deletedCategories.some(d => d.trim().toLowerCase() === trimmedCat.toLowerCase());
      const hasProducts = products.some(p => p.category?.trim().toLowerCase() === trimmedCat.toLowerCase());
      if (isDeleted && !hasProducts) {
        return;
      }
      if (!combined.some(c => c.toLowerCase() === trimmedCat.toLowerCase())) {
        combined.push(trimmedCat);
      }
    });
    return combined;
  }, [products, categoryCodes, savedCustomCategories, deletedCategories]);

  // Count subcategories for each category (excluding inactive products)
  const categoryCounts = React.useMemo(() => {
    const counts: Record<string, number> = {};
    products.forEach(p => {
      if (p.isActive === false) return;
      const cat = (p.category?.trim() || 'Lainnya').toLowerCase();
      counts[cat] = (counts[cat] || 0) + 1;
    });
    return counts;
  }, [products]);

  // Subcategories belonging strictly to selectedCategory (excluding inactive products)
  const filteredSubcategories = React.useMemo(() => {
    if (!selectedCategory) return [];
    return products.filter(p => {
      if (p.isActive === false) return false;
      const pCat = (p.category?.trim() || '').toLowerCase();
      const sCat = selectedCategory.trim().toLowerCase();
      if (sCat === 'lainnya' || sCat === 'umum') {
        return pCat === sCat || !pCat;
      }
      return pCat === sCat;
    });
  }, [products, selectedCategory]);

  const handleAddNewCategory = async (catName: string) => {
    const trimmed = catName.trim();
    if (!trimmed) {
      alert("Nama kategori tidak boleh kosong.");
      return;
    }

    const alreadyExists = availableCategories.some(
      c => c.trim().toLowerCase() === trimmed.toLowerCase()
    );
    if (alreadyExists) {
      alert(`Kategori "${trimmed}" sudah tersedia.`);
      return;
    }

    // 1. Save to state and localStorage for instant offline & reload persistence
    const updatedCustom = Array.from(new Set([...savedCustomCategories, trimmed]));
    setSavedCustomCategories(updatedCustom);
    try {
      localStorage.setItem('studio_custom_saved_categories', JSON.stringify(updatedCustom));
    } catch (e) {
      console.warn("Failed saving custom categories to localStorage", e);
    }

    // 1b. Remove from deletedCategories if previously marked as deleted
    const updatedDeleted = deletedCategories.filter(d => d.trim().toLowerCase() !== trimmed.toLowerCase());
    setDeletedCategories(updatedDeleted);
    try {
      localStorage.setItem('studio_deleted_categories', JSON.stringify(updatedDeleted));
    } catch (e) {}

    // 1b. Record creation timestamp for sorting
    const nowTime = Date.now();
    const updatedTimes = { ...categoryTimestamps, [trimmed.toLowerCase()]: nowTime };
    setCategoryTimestamps(updatedTimes);
    try {
      localStorage.setItem('studio_category_created_at', JSON.stringify(updatedTimes));
    } catch (e) {
      console.warn("Failed saving category timestamp", e);
    }

    // 2. Persist to Firestore if onSaveCategoryCode is available
    if (onSaveCategoryCode) {
      try {
        await onSaveCategoryCode({
          categoryName: trimmed,
          code: getFallbackCategoryCode(trimmed),
          lastNumber: 0
        });
      } catch (err) {
        console.warn("Failed syncing category to Firestore receipt_counters:", err);
      }
    }

    // 3. Automatically select the newly created category
    handleSelectCategory(trimmed);
  };

  const handleSelectCategory = (cat: string) => {
    setSelectedCategory(cat);

    // If previous subcategory does not belong to new category, reset it
    if (qService) {
      const stillBelongs = products.some(p => {
        const pCat = (p.category?.trim() || '').toLowerCase();
        const nCat = cat.trim().toLowerCase();
        const catMatch = (nCat === 'lainnya' || nCat === 'umum') ? (pCat === nCat || !pCat) : (pCat === nCat);
        return catMatch && p.name.toLowerCase() === qService.toLowerCase();
      });
      if (!stillBelongs) {
        setQService('');
        setQPrice('');
        setSelectedProductId(null);
        setSelectedProductMeta(null);
      }
    }
  };

  const handleClearCategory = () => {
    setSelectedCategory('');
    setQService('');
    setQPrice('');
    setSelectedProductId(null);
    setSelectedProductMeta(null);
  };

  // State to control Category Management Modal
  const [isCategoryManageOpen, setIsCategoryManageOpen] = useState(false);

  // Edit Category Name
  const handleEditCategory = async (oldName: string, newName: string) => {
    const oldNorm = oldName.trim().toLowerCase();
    const newTrimmed = newName.trim();

    if (!newTrimmed) {
      alert("Nama kategori tidak boleh kosong.");
      return;
    }

    if (newTrimmed.toLowerCase() !== oldNorm) {
      const exists = availableCategories.some(c => c.trim().toLowerCase() === newTrimmed.toLowerCase());
      if (exists) {
        alert(`Kategori "${newTrimmed}" sudah tersedia.`);
        return;
      }
    }

    // 1. Update all products having oldName to newTrimmed
    if (onUpdateProduct) {
      const matchingProducts = products.filter(p => (p.category?.trim() || '').toLowerCase() === oldNorm);
      for (const prod of matchingProducts) {
        try {
          await onUpdateProduct({ ...prod, category: newTrimmed });
        } catch (e) {
          console.error("Error updating product category:", e);
        }
      }
    }

    // 2. Update localStorage savedCustomCategories
    const updatedCustom = savedCustomCategories.map(c => 
      c.trim().toLowerCase() === oldNorm ? newTrimmed : c
    );
    if (!updatedCustom.some(c => c.trim().toLowerCase() === newTrimmed.toLowerCase())) {
      updatedCustom.push(newTrimmed);
    }
    setSavedCustomCategories(updatedCustom);
    try {
      localStorage.setItem('studio_custom_saved_categories', JSON.stringify(updatedCustom));
    } catch (e) {
      console.warn("Failed saving custom categories to localStorage", e);
    }

    // 2b. Update timestamp mapping for renamed category
    const updatedTimes = { ...categoryTimestamps };
    if (updatedTimes[oldNorm]) {
      updatedTimes[newTrimmed.toLowerCase()] = updatedTimes[oldNorm];
      delete updatedTimes[oldNorm];
    } else {
      updatedTimes[newTrimmed.toLowerCase()] = Date.now();
    }
    setCategoryTimestamps(updatedTimes);
    try {
      localStorage.setItem('studio_category_created_at', JSON.stringify(updatedTimes));
    } catch (e) {}

    // 3. Update Firestore category code
    if (onSaveCategoryCode) {
      try {
        await onSaveCategoryCode({
          categoryName: newTrimmed,
          code: getFallbackCategoryCode(newTrimmed),
          lastNumber: 0
        });
      } catch (e) {
        console.warn("Failed updating category code:", e);
      }
    }

    // 4. If current selected category is oldName, update it
    if (selectedCategory.trim().toLowerCase() === oldNorm) {
      setSelectedCategory(newTrimmed);
    }

    alert(`Nama kategori berhasil diubah menjadi "${newTrimmed}".`);
  };

  // Delete Category (supports skipConfirm for bulk deletion)
  const handleDeleteCategory = async (catName: string, skipConfirm: boolean = false): Promise<boolean> => {
    const norm = catName.trim().toLowerCase();

    // 1. Check if category still has subcategories
    const relatedProducts = products.filter(p => (p.category?.trim() || '').toLowerCase() === norm);
    if (relatedProducts.length > 0) {
      if (!skipConfirm) {
        alert(`Kategori "${catName}" tidak dapat dihapus karena masih memiliki ${relatedProducts.length} subkategori/layanan (${relatedProducts.map(p => p.name).slice(0, 3).join(', ')}${relatedProducts.length > 3 ? '...' : ''}). Hapus atau pindahkan subkategori terlebih dahulu.`);
      }
      return false;
    }

    // 2. Check if used in templates
    const usedInTemplates = quickTemplates.filter(t => 
      t.items.some(i => (i.category?.trim() || '').toLowerCase() === norm)
    );
    if (usedInTemplates.length > 0) {
      if (skipConfirm) {
        return false; // Preserve template-referenced categories during bulk action
      }
      const proceed = window.confirm(
        `Peringatan: Kategori "${catName}" digunakan dalam ${usedInTemplates.length} template (${usedInTemplates.map(t => t.name).join(', ')}). Yakin ingin tetap menghapus kategori ini dari daftar pilihan?`
      );
      if (!proceed) return false;
    } else {
      if (!skipConfirm) {
        const proceed = window.confirm(`Apakah Anda yakin ingin menghapus kategori "${catName}"?`);
        if (!proceed) return false;
      }
    }

    // 3. Mark as deleted in studio_deleted_categories so default categories won't reappear
    const updatedDeleted = Array.from(new Set([...deletedCategories, norm]));
    setDeletedCategories(updatedDeleted);
    try {
      localStorage.setItem('studio_deleted_categories', JSON.stringify(updatedDeleted));
    } catch (e) {
      console.warn("Failed saving deleted categories to localStorage", e);
    }

    // 4. Remove from localStorage savedCustomCategories
    const updatedCustom = savedCustomCategories.filter(c => c.trim().toLowerCase() !== norm);
    setSavedCustomCategories(updatedCustom);
    try {
      localStorage.setItem('studio_custom_saved_categories', JSON.stringify(updatedCustom));
    } catch (e) {
      console.warn("Failed saving custom categories to localStorage", e);
    }

    // 4b. Remove timestamp for deleted category
    const updatedTimes = { ...categoryTimestamps };
    delete updatedTimes[norm];
    setCategoryTimestamps(updatedTimes);
    try {
      localStorage.setItem('studio_category_created_at', JSON.stringify(updatedTimes));
    } catch (e) {}

    // 5. Remove from Firestore if onDeleteCategoryCode is available
    if (onDeleteCategoryCode) {
      const codeMatch = (categoryCodes || []).find(c => c.categoryName.trim().toLowerCase() === norm);
      if (codeMatch && codeMatch.code) {
        try {
          await onDeleteCategoryCode(codeMatch.code);
        } catch (e) {
          console.warn("Failed deleting category code from Firestore:", e);
        }
      }
    }

    // 6. If currently selectedCategory is this category, reset selection safely
    if (selectedCategory.trim().toLowerCase() === norm) {
      setSelectedCategory('');
      setQService('');
      setQPrice('');
    }

    if (!skipConfirm) {
      alert(`Kategori "${catName}" berhasil dihapus.`);
    }
    return true;
  };

  // Add Subcategory
  const handleAddSubcategory = async (categoryName: string, subcatName: string, price: number) => {
    if (!onAddProduct) {
      alert("Fungsi penyimpanan produk tidak tersedia.");
      return;
    }
    const newProduct: Product = {
      id: `prod-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      name: subcatName.trim(),
      category: categoryName.trim(),
      price: Math.max(0, price || 0),
      type: 'Jasa',
      description: `Layanan ${categoryName.trim()} - ${subcatName.trim()}`
    };

    try {
      await onAddProduct(newProduct);
      alert(`Subkategori "${subcatName}" berhasil ditambahkan ke kategori "${categoryName}".`);
    } catch (e) {
      console.error("Gagal menambahkan subkategori:", e);
      alert("Gagal menambahkan subkategori.");
    }
  };

  // Edit Subcategory
  const handleEditSubcategory = async (product: Product, newName: string, newPrice: number) => {
    if (!onUpdateProduct) {
      alert("Fungsi pembaruan produk tidak tersedia.");
      return;
    }

    try {
      await onUpdateProduct({
        ...product,
        name: newName.trim(),
        price: Math.max(0, newPrice || 0)
      });
      // If active quick input service matches, sync it
      if (qService.toLowerCase() === product.name.toLowerCase()) {
        setQService(newName.trim());
        setQPrice(String(newPrice));
      }
      alert(`Subkategori "${newName}" berhasil diperbarui.`);
    } catch (e) {
      console.error("Gagal memperbarui subkategori:", e);
      alert("Gagal memperbarui subkategori.");
    }
  };

  // Delete Subcategory
  const handleDeleteSubcategory = async (product: Product) => {
    if (!onDeleteProduct) {
      alert("Fungsi penghapusan produk tidak tersedia.");
      return;
    }

    // Check template usage warning
    const usedInTemplates = quickTemplates.filter(t => 
      t.items.some(i => i.name.toLowerCase() === product.name.toLowerCase())
    );
    let confirmMsg = `Apakah Anda yakin ingin menghapus subkategori "${product.name}"?`;
    if (usedInTemplates.length > 0) {
      confirmMsg = `Peringatan: Subkategori "${product.name}" digunakan dalam ${usedInTemplates.length} template (${usedInTemplates.map(t => t.name).join(', ')}). Yakin ingin menghapusnya?`;
    }

    const proceed = window.confirm(confirmMsg);
    if (!proceed) return;

    try {
      await onDeleteProduct(product.id);
      if (qService.toLowerCase() === product.name.toLowerCase()) {
        setQService('');
        setQPrice('');
      }
      alert(`Subkategori "${product.name}" berhasil dihapus.`);
    } catch (e) {
      console.error("Gagal menghapus subkategori:", e);
      alert("Gagal menghapus subkategori.");
    }
  };

  const handleSubcategoryChange = (val: string) => {
    setQService(val);

    // Auto-fill price and metadata if subcategory exists in active products
    const trimmedVal = val.trim().toLowerCase();
    const match = filteredSubcategories.find(p => p.name.toLowerCase() === trimmedVal) 
      || products.find(p => p.isActive !== false && p.name.toLowerCase() === trimmedVal);

    if (match) {
      setQPrice(match.price.toString());
      setSelectedProductId(match.id);
      setSelectedProductMeta({ type: match.type, description: match.description });
    } else {
      setSelectedProductId(null);
      setSelectedProductMeta(null);
    }
  };

  const handleAddCustomCategory = () => {
    const trimmed = customCategoryName.trim();
    if (!trimmed) {
      alert("Mohon masukkan nama kategori.");
      return;
    }

    const newItem: QuickItem = {
      id: `q-custom-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      name: trimmed,
      category: trimmed,
      price: 0,
      qty: 1,
      people: 1,
      discount: 0
    };

    setQItems(prev => [...prev, newItem]);
    setCustomCategoryName('');
  };

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setQPhone(val);
    setShowNamePrompt(false);

    const clean = val.replace(/\D/g, '');
    if (clean.length >= 3) {
        const matches = customers.filter(c => 
            (c.phone && c.phone.replace(/\D/g, '').includes(clean)) || 
            c.name.toLowerCase().includes(val.toLowerCase())
        );
        setFilteredCustomers(matches);
        setShowSuggestions(matches.length > 0);

        // Auto fill customer name if phone matches saved customer
        const exactMatch = customers.find(c => c.phone && c.phone.replace(/\D/g, '') === clean);
        if (exactMatch) {
            setQName(exactMatch.name);
        }
    } else {
        setShowSuggestions(false);
    }
  };

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setQName(val);
    setShowNamePrompt(false);
    
    // Check if input looks like a phone number typed directly into name field
    const cleanDigits = val.replace(/\D/g, '');
    if (/^[0-9+\-\s()]+$/.test(val) && cleanDigits.length >= 8 && !qPhone) {
        setQPhone(val);
    }

    if (val.length > 1) {
        const matches = customers.filter(c => 
            c.name.toLowerCase().includes(val.toLowerCase()) || 
            (c.phone && c.phone.includes(val))
        );
        setFilteredCustomers(matches);
        setShowSuggestions(matches.length > 0);
    } else {
        setShowSuggestions(false);
    }
  };

  const selectCustomer = (customer: Customer) => {
      setQName(customer.name);
      setQPhone(customer.phone);
      setShowSuggestions(false);
      setShowNamePrompt(false);
  };

  const handleAddItem = () => {
    if (!qService || !qPrice) {
        alert("Mohon isi Nama Produk / Layanan dan Harga.");
        return;
    }

    const price = parseInt(qPrice) || 0;
    const qty = parseInt(qQty) || 1;
    const people = parseInt(qPeople) || 1;
    const discount = parseInt(qDiscount) || 0;

    const newItem: QuickItem = {
        id: `q-item-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        name: qService.trim(),
        price: price,
        qty: qty,
        people: people,
        discount: discount,
        category: selectedCategory || (selectedProductId ? products.find(p => p.id === selectedProductId)?.category : undefined),
        productId: selectedProductId || undefined,
        type: selectedProductMeta?.type,
        description: selectedProductMeta?.description
    };

    setQItems([...qItems, newItem]);
    setItemAddedFeedback(true);
    setTimeout(() => setItemAddedFeedback(false), 2000);

    // Reset Item Form for next input
    setQService('');
    setQPrice('');
    setSelectedProductId(null);
    setSelectedProductMeta(null);
    setQQty('1');
    setQPeople('1');
    setQDiscount('');
  };

  const handleUpdateItem = (id: string, updates: Partial<QuickItem>) => {
    setQItems(prev => prev.map(item => item.id === id ? { ...item, ...updates } : item));
  };

  const handleRemoveItem = (id: string) => {
      setQItems(qItems.filter(i => i.id !== id));
  };

  const executeQuickSubmit = async (nameVal: string, phoneVal: string) => {
    const cleanPhone = phoneVal.replace(/\D/g, '');
    const cleanName = nameVal.trim().toLowerCase();

    // 1. Check if customer is already registered by phone number
    let existingCust = cleanPhone && cleanPhone.length >= 3 
        ? customers.find(c => c.phone && c.phone.replace(/\D/g, '') === cleanPhone)
        : null;

    // 2. If not matched by phone, check if matched by exact name
    if (!existingCust && cleanName && cleanName !== 'pelanggan umum') {
        existingCust = customers.find(c => c.name.trim().toLowerCase() === cleanName);
    }

    // AUTOMATIC BACKGROUND SAVE: If customer is NOT registered yet, save to Daftar Pelanggan automatically
    if (!existingCust && nameVal && nameVal.toLowerCase() !== 'pelanggan umum') {
        const newCustomer: Customer = {
            id: `cust-${Date.now()}`,
            name: nameVal,
            phone: phoneVal || ''
        };
        if (onAddCustomer) {
            await onAddCustomer(newCustomer);
        }
    }

    const globalMult = parseInt(trxPeopleCount) || 1;

    // Apply global multiplier to items' people count and ensure numeric normalization
    const finalItems = qItems.map(item => {
        const qty = Math.max(1, parseInt(String(item.qty)) || 1);
        const people = Math.max(1, parseInt(String(item.people)) || 1);
        const price = Math.max(0, parseInt(String(item.price)) || 0);
        const discount = Math.max(0, parseInt(String(item.discount)) || 0);
        return {
            ...item,
            qty,
            price,
            discount,
            people: people * globalMult,
            note: (item.note || '').trim() || undefined
        };
    });

    const savedSale = await onQuickSale({
      customerName: nameVal,
      customerPhone: phoneVal || '',
      items: finalItems,
      note: transactionNote.trim() || undefined
    });

    handleReset();
    setIsQuickModalOpen(false);

    if (savedSale) {
        setPrintReceiptSale(savedSale);
    }
  };

  const handleQuickSubmit = async () => {
    if (qItems.length === 0) {
        alert("Belum ada item yang ditambahkan.");
        return;
    }

    let phoneVal = qPhone.trim();
    let nameVal = qName.trim();

    // If qName only consists of digits/phone format, treat it as phone and request real name
    const isNameDigitsOnly = /^[0-9+\-\s()]+$/.test(nameVal) && nameVal.replace(/\D/g, '').length >= 8;
    if (isNameDigitsOnly) {
        if (!phoneVal) phoneVal = nameVal;
        if (nameVal === phoneVal) nameVal = '';
    }

    // If customer name is empty, show Customer Name pop-up before processing
    if (!nameVal || nameVal === phoneVal) {
        setPopupCustomerName('');
        setPopupCustomerPhone(phoneVal);
        setPopupNameError('');
        setIsCustomerNamePopupOpen(true);
        return;
    }

    await executeQuickSubmit(nameVal, phoneVal);
  };

  const handlePopupContinueSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmedName = popupCustomerName.trim();
    if (!trimmedName) {
        setPopupNameError('Nama pelanggan wajib diisi sebelum transaksi diproses.');
        return;
    }
    const trimmedPhone = popupCustomerPhone.trim();
    const finalPhone = trimmedPhone || qPhone.trim();
    setQName(trimmedName);
    if (trimmedPhone) {
        setQPhone(trimmedPhone);
    }
    setPopupNameError('');
    setIsCustomerNamePopupOpen(false);
    await executeQuickSubmit(trimmedName, finalPhone);
  };

  const handleSendWhatsApp = (sale: Sale) => {
    let targetPhone = sale.customerPhone?.trim() || '';
    if (!targetPhone) {
        const input = window.prompt("Masukkan nomor WhatsApp pelanggan (contoh: 081234567890):");
        if (!input) return;
        targetPhone = input.trim();
    }
    
    let cleanPhone = targetPhone.replace(/\D/g, '');
    if (cleanPhone.startsWith('0')) {
        cleanPhone = '62' + cleanPhone.substring(1);
    }
    
    if (cleanPhone.length < 8) {
        alert("Nomor WhatsApp tidak valid. Mohon periksa kembali nomor telepon.");
        return;
    }

    const storeName = (storeConfig || STORE_INFO).name;
    const itemsList = sale.items.map(i => `- ${i.name} (${i.qty}x) : ${formatRupiah(i.price * i.qty * (i.people || 1))}`).join('\n');
    const msg = `*STRUK TRANSAKSI - ${storeName}*\nNo: ${sale.id?.slice(0, 8) || '-'}\nPelanggan: ${sale.customerName || 'Umum'}\n---------------------------\n${itemsList}\n---------------------------\n*TOTAL: ${formatRupiah(sale.total)}*\nStatus: ${sale.status} (${sale.paymentMethod})\n\nTerima kasih telah bertransaksi di ${storeName}!`;

    const waUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(msg)}`;
    
    // Create an invisible anchor element to safely trigger WhatsApp in iframe environments
    const link = document.createElement('a');
    link.href = waUrl;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    setTimeout(() => {
        if (document.body.contains(link)) {
            document.body.removeChild(link);
        }
    }, 100);
  };

  const getAppNameById = (id: string) => {
    const found = APP_OPTIONS.find(a => a.id === id);
    return found ? found.name : 'Aplikasi Cetak Nota';
  };

  const handleDownloadReceiptJpg = async () => {
    if (!printReceiptSale || isDownloadingJpg) return;
    setIsDownloadingJpg(true);
    setDownloadFeedback(null);
    try {
      let res;
      if (onDownloadJpg) {
        res = await onDownloadJpg(printReceiptSale);
      } else {
        res = await downloadReceiptAsJpg(printReceiptSale, storeConfig || STORE_INFO, 'receipt-thermal-preview');
      }

      const successMsg = res?.message || `Nota ${res?.filename || ''} berhasil diunduh.`;
      setDownloadFeedback({ text: successMsg, type: 'success' });

      setTimeout(() => {
        setDownloadFeedback((prev) => (prev?.type === 'success' ? null : prev));
      }, 5000);
    } catch (err: any) {
      console.error("Download JPG error:", err);
      const errMsg = err instanceof Error ? err.message : String(err);
      setDownloadFeedback({ text: `Gagal ekspor JPG: ${errMsg}`, type: 'error' });
      alert(`Gagal mengekspor nota ke berkas JPG:\n${errMsg}`);
    } finally {
      setIsDownloadingJpg(false);
    }
  };

  const handleAlwaysOpenWithApp = async () => {
    if (!printReceiptSale || isExportingJpg) return;

    // Check if user already configured a default application
    const savedApp = localStorage.getItem('default_jpg_viewer_app');
    const alwaysUse = localStorage.getItem('always_use_default_app') === 'true';

    if (savedApp && alwaysUse) {
      // Default app already configured -> Open directly without showing dialog
      setIsExportingJpg(true);
      try {
        await executeOpenFileWithApp(savedApp);
      } finally {
        setIsExportingJpg(false);
      }
    } else {
      // Export file data to preview details in dialog
      setIsExportingJpg(true);
      try {
        const exported = await exportReceiptJpgFile(printReceiptSale, storeConfig || STORE_INFO, 'receipt-thermal-preview');
        setExportedJpgData(exported);
        setSelectedAppId(savedApp || 'rawbt');
        setIsOpenWithModalOpen(true);
      } catch (error) {
        alert("Proses ekspor JPG gagal: " + (error instanceof Error ? error.message : "File tidak dapat dibuat."));
      } finally {
        setIsExportingJpg(false);
      }
    }
  };

  const handleConfirmOpenWith = async () => {
    if (!printReceiptSale) return;

    if (alwaysUseApp) {
      localStorage.setItem('default_jpg_viewer_app', selectedAppId);
      localStorage.setItem('always_use_default_app', 'true');
      setSavedDefaultApp(selectedAppId);
    }

    setIsOpenWithModalOpen(false);
    await executeOpenFileWithApp(selectedAppId);
  };

  const executeOpenFileWithApp = async (appId: string) => {
    if (!printReceiptSale) return;
    const appName = getAppNameById(appId);
    setIsExportingJpg(true);
    try {
      const res = await launchPrintApp(printReceiptSale, storeConfig || STORE_INFO, appId, 'receipt-thermal-preview');
      if (res.success) {
        setDownloadFeedback({ text: res.message, type: 'success' });
      } else {
        if (res.needInstall) {
          const wantInstall = window.confirm(
            `${res.message}\n\nApakah Anda ingin membuka Google Play Store untuk mengunduh aplikasi RawBT Print Service sekarang?`
          );
          if (wantInstall) {
            window.open('https://play.google.com/store/apps/details?id=ru.a402d.rawbtprinter', '_blank');
          }
        } else {
          setDownloadFeedback({ text: res.message, type: 'error' });
          alert(res.message);
        }
      }
    } catch (err: any) {
      const msg = err instanceof Error ? err.message : String(err);
      setDownloadFeedback({ text: `Gagal membuka ${appName}: ${msg}`, type: 'error' });
      alert(`Gagal membuka ${appName}: ${msg}`);
    } finally {
      setIsExportingJpg(false);
    }
  };

  const handleResetDefaultApp = () => {
    localStorage.removeItem('default_jpg_viewer_app');
    localStorage.removeItem('always_use_default_app');
    setSavedDefaultApp(null);
    alert("Pengaturan aplikasi default untuk cetak nota berhasil direset. Dialog 'Buka Dengan' akan ditampilkan kembali.");
  };

  const handleReset = () => {
    setQName('');
    setQPhone('');
    setShowNamePrompt(false);
    setQItems([]);
    setSelectedTemplateId(null);
    setSelectedCategory('');
    setCustomCategoryName('');
    setQService('');
    setQPrice('');
    setSelectedProductId(null);
    setSelectedProductMeta(null);
    setQQty('1');
    setQPeople('1');
    setQDiscount('');
    setTrxPeopleCount('1');
    setShowSuggestions(false);
    setShowSaveTemplate(false);
    setIsEditingTemplate(false);
    setTemplateName('');
    setTransactionNote('');
    setIsCustomCategoryOpen(false);
    setIsInputSectionOpen(true);
    setItemAddedFeedback(false);
    setConfirmReset(false);
    setIsCustomerNamePopupOpen(false);
    setPopupCustomerName('');
    setPopupCustomerPhone('');
    setPopupNameError('');
  };

  const calculateSubtotal = () => {
      // Formula: (Price * Qty * People) - Discount
      return qItems.reduce((acc, item) => {
          const qty = Math.max(0, parseInt(String(item.qty)) || 0);
          const people = Math.max(0, parseInt(String(item.people)) || 0);
          const price = Math.max(0, parseInt(String(item.price)) || 0);
          const discount = Math.max(0, parseInt(String(item.discount)) || 0);
          return acc + Math.max(0, (price * qty * people) - discount);
      }, 0);
  };

  const calculateGrandTotal = () => {
      const sub = calculateSubtotal();
      const mult = parseInt(trxPeopleCount) || 1;
      return sub * mult;
  };

  const handleLoadTemplate = (template: QuickTransactionTemplate) => {
      // Sync items with current product prices from master
      const syncedItems = template.items.map(item => {
          const product = products.find(p => 
              (item.productId && p.id === item.productId) || 
              (item.id && p.id === item.id) || 
              p.name.toLowerCase() === item.name.toLowerCase()
          );
          return {
              ...item,
              id: `q-item-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
              productId: product ? product.id : item.productId,
              category: item.category || (product ? product.category : undefined),
              type: item.type || (product ? product.type : undefined),
              description: item.description || (product ? product.description : undefined),
              // Use current master product price if available, otherwise keep template snapshot price
              price: product ? product.price : item.price,
              note: undefined
          };
      });

      setQItems(syncedItems);
      setSelectedTemplateId(template.id);
      setIsEditingTemplate(false);
      setShowSaveTemplate(false);
      // Reset multiplier to default 1 when loading template, as template logic is item-based
      setTrxPeopleCount('1'); 
      setTransactionNote('');
  };

  const handleStartEditTemplate = (template: QuickTransactionTemplate) => {
      handleLoadTemplate(template);
      setTemplateName(template.name);
      setIsEditingTemplate(true);
      setShowSaveTemplate(false);
  };

  const handleClearTemplate = () => {
      setSelectedTemplateId(null);
      setIsEditingTemplate(false);
      setShowSaveTemplate(false);
      setTemplateName('');
      setQItems([]);
  };

  const handleOpenCreateTemplate = () => {
      setIsEditingTemplate(false);
      setTemplateName('');
      setShowSaveTemplate(true);
  };

  const handleOpenUpdateTemplate = () => {
      if (!selectedTemplateId) return;
      const curTpl = quickTemplates.find(t => t.id === selectedTemplateId);
      setTemplateName(curTpl ? curTpl.name : '');
      setShowSaveTemplate(false);
      setIsEditingTemplate(true);
  };

  const handleCancelTemplateMode = () => {
      setShowSaveTemplate(false);
      setIsEditingTemplate(false);
      setTemplateName('');
  };

  const handleSaveCurrentTemplate = async () => {
      const trimmedName = templateName.trim();
      if (!trimmedName) {
          alert("Masukkan nama template terlebih dahulu.");
          return;
      }

      if (qItems.length === 0) {
          alert("Tambahkan minimal satu item transaksi untuk membuat template.");
          return;
      }
      
      const uniqueTemplateId = `tpl-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
      const newTemplate: QuickTransactionTemplate = {
          id: uniqueTemplateId,
          name: trimmedName,
          items: qItems.map((item, idx) => ({
              id: `tpl-item-${Date.now()}-${idx}-${Math.random().toString(36).substring(2, 6)}`,
              name: item.name || 'Layanan',
              category: item.category || '',
              price: Math.max(0, parseInt(String(item.price)) || 0),
              qty: Math.max(1, parseInt(String(item.qty)) || 1),
              people: Math.max(1, parseInt(String(item.people)) || 1),
              discount: Math.max(0, parseInt(String(item.discount)) || 0)
          }))
      };

      try {
          await onSaveTemplate(newTemplate);
          setShowSaveTemplate(false);
          setTemplateName('');
          setSelectedTemplateId(uniqueTemplateId);
          alert(`Template baru "${trimmedName}" berhasil dibuat dan disimpan!`);
      } catch (error) {
          console.error("Gagal menyimpan template baru:", error);
          alert("Terjadi kesalahan saat menyimpan template baru.");
      }
  };

  const handleUpdateTemplate = async () => {
      if (!selectedTemplateId) {
          alert("Tidak ada template yang sedang dipilih untuk diperbarui.");
          return;
      }
      const curTpl = quickTemplates.find(t => t.id === selectedTemplateId);
      const targetName = curTpl ? curTpl.name : '';
      const nameToSave = templateName.trim() || targetName;
      if (!nameToSave) {
          alert("Masukkan nama template terlebih dahulu.");
          return;
      }

      if (qItems.length === 0) {
          alert("Daftar item tidak boleh kosong saat memperbarui template.");
          return;
      }

      const confirmUpdate = window.confirm(
          `Perbarui template "${targetName || nameToSave}" dengan ${qItems.length} item transaksi saat ini?`
      );
      if (!confirmUpdate) return;

      const updatedTemplate: QuickTransactionTemplate = {
          id: selectedTemplateId,
          name: nameToSave,
          items: qItems.map((item, idx) => ({
              id: `tpl-item-${Date.now()}-${idx}-${Math.random().toString(36).substring(2, 6)}`,
              name: item.name || 'Layanan',
              category: item.category || '',
              price: Math.max(0, parseInt(String(item.price)) || 0),
              qty: Math.max(1, parseInt(String(item.qty)) || 1),
              people: Math.max(1, parseInt(String(item.people)) || 1),
              discount: Math.max(0, parseInt(String(item.discount)) || 0)
          }))
      };

      try {
          await onSaveTemplate(updatedTemplate);
          setIsEditingTemplate(false);
          setShowSaveTemplate(false);
          setTemplateName('');
          alert(`Template "${nameToSave}" berhasil diperbarui!`);
      } catch (error) {
          console.error("Gagal memperbarui template:", error);
          alert("Terjadi kesalahan saat memperbarui template.");
      }
  };

  return (
    <div className="p-3 sm:p-6 md:p-8 space-y-5 sm:space-y-6 pb-20 lg:pb-8">
      {/* Header with Quick Action */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-gray-800">Dasbor Studio</h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-0.5">Selamat datang kembali, <span className="text-blue-600 font-medium">Nanda Humaidillah</span>.</p>
        </div>
        <button 
            type="button"
            onClick={() => {
                handleReset(); // Ensure clean state on open
                setIsQuickModalOpen(true);
            }}
            className="w-full sm:w-auto bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white px-5 py-3 rounded-xl shadow-sm font-bold flex items-center justify-center gap-2 transition-all min-h-[44px]"
        >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
            Transaksi Cepat
        </button>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* Card 1 */}
        <div className="bg-white p-4 sm:p-5 rounded-xl border border-gray-100 shadow-sm flex flex-col justify-between min-h-[110px] sm:h-32">
          <div className="flex justify-between items-start">
            <div className="text-xs sm:text-sm font-medium text-gray-500">Total Pendapatan</div>
            <div className="bg-blue-50 p-1.5 sm:p-2 rounded-lg text-blue-600">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 sm:h-5 sm:w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
              </svg>
            </div>
          </div>
          <div>
            <div className="text-lg sm:text-2xl font-bold text-gray-800 truncate">{formatRupiah(totalRevenue)}</div>
            <div className="text-[10px] sm:text-xs text-gray-400 mt-0.5">Total pemasukan</div>
          </div>
        </div>

        {/* Card 2 */}
        <div className="bg-white p-4 sm:p-5 rounded-xl border border-gray-100 shadow-sm flex flex-col justify-between min-h-[110px] sm:h-32">
          <div className="flex justify-between items-start">
            <div className="text-xs sm:text-sm font-medium text-gray-500">Pekerjaan Aktif</div>
            <div className="bg-orange-50 p-1.5 sm:p-2 rounded-lg text-orange-600">
               <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 sm:h-5 sm:w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
              </svg>
            </div>
          </div>
          <div>
            <div className="text-lg sm:text-2xl font-bold text-gray-800">{activeJobs}</div>
            <div className="inline-flex items-center px-2 py-0.5 rounded text-[10px] sm:text-xs font-medium bg-orange-100 text-orange-800 mt-0.5">
              Hari Ini
            </div>
          </div>
        </div>

        {/* Card 3 */}
        <div className="bg-white p-4 sm:p-5 rounded-xl border border-gray-100 shadow-sm flex flex-col justify-between min-h-[110px] sm:h-32">
          <div className="flex justify-between items-start">
            <div className="text-xs sm:text-sm font-medium text-gray-500">Peringatan Stok</div>
            <div className="bg-green-50 p-1.5 sm:p-2 rounded-lg text-green-600">
               <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 sm:h-5 sm:w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
              </svg>
            </div>
          </div>
          <div>
            <div className="text-lg sm:text-2xl font-bold text-gray-800">0</div>
            <div className="inline-flex items-center px-2 py-0.5 rounded text-[10px] sm:text-xs font-medium bg-green-100 text-green-800 mt-0.5">
              Stok Aman
            </div>
          </div>
        </div>

         {/* Card 4 */}
         <div className="bg-white p-4 sm:p-5 rounded-xl border border-gray-100 shadow-sm flex flex-col justify-between min-h-[110px] sm:h-32">
          <div className="flex justify-between items-start">
            <div className="text-xs sm:text-sm font-medium text-gray-500">Total Pelanggan</div>
            <div className="bg-blue-50 p-1.5 sm:p-2 rounded-lg text-blue-600">
               <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 sm:h-5 sm:w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
            </div>
          </div>
          <div>
            <div className="text-lg sm:text-2xl font-bold text-gray-800">{totalCustomers}</div>
             <div className="inline-flex items-center px-2 py-0.5 rounded text-[10px] sm:text-xs font-medium bg-blue-100 text-blue-800 mt-0.5">
              Terdaftar
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6">
        {/* Recent Transactions Table (Now Full Width and Responsive Cards on Mobile) */}
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
            <div className="p-4 border-b border-gray-100 flex justify-between items-center">
                <h3 className="font-semibold text-gray-800 text-sm sm:text-base">Transaksi Terakhir</h3>
                <button type="button" onClick={onNavigateToPos} className="text-xs sm:text-sm text-blue-600 hover:text-blue-800 font-bold min-h-[36px] px-2 flex items-center">
                    Lihat Semua &rarr;
                </button>
            </div>
            
            {/* Desktop Table View */}
            <div className="hidden sm:block overflow-x-auto">
                <table className="w-full text-sm text-left">
                    <thead className="text-xs text-gray-500 uppercase bg-gray-50">
                        <tr>
                            <th className="px-4 py-3">ID</th>
                            <th className="px-4 py-3">Pelanggan</th>
                            <th className="px-4 py-3">Layanan</th>
                            <th className="px-4 py-3">Status</th>
                            <th className="px-4 py-3 text-right">Jumlah</th>
                            <th className="px-4 py-3 text-center">Aksi</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                        {sales.length === 0 ? (
                            <tr>
                                <td colSpan={6} className="px-4 py-8 text-center text-gray-400 italic">
                                    Belum ada transaksi.
                                </td>
                            </tr>
                        ) : (
                            sales.slice(0, 10).map((sale) => {
                                const phone = sale.customerPhone || customers.find(c => c.name.toLowerCase() === sale.customerName?.toLowerCase())?.phone || '';
                                return (
                                    <tr key={sale.id} className="hover:bg-gray-50 transition-colors">
                                        <td className="px-4 py-3 font-mono text-xs text-gray-500">{sale.id?.substring(0, 8)}...</td>
                                        <td className="px-4 py-3 font-medium text-gray-800">{sale.customerName || '-'}</td>
                                        <td className="px-4 py-3 text-gray-600">
                                            {sale.items.length} Item ({sale.items[0]?.name})
                                        </td>
                                        <td className="px-4 py-3">
                                            <span className={`text-xs px-2.5 py-1 rounded-full font-semibold ${
                                                sale.status === 'Lunas' ? 'bg-green-100 text-green-800' : 
                                                sale.status === 'DP' ? 'bg-yellow-100 text-yellow-800' : 'bg-red-100 text-red-800'
                                            }`}>
                                                {sale.status}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3 text-right font-medium text-gray-800">{formatRupiah(sale.subtotal)}</td>
                                        <td className="px-4 py-3 text-center">
                                            {onOpenWA && (
                                                <button
                                                    type="button"
                                                    onClick={() => onOpenWA(phone)}
                                                    title={phone ? `QuickLink WA (${phone})` : "Ke QuickLink WA"}
                                                    className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-emerald-50 hover:bg-emerald-600 text-emerald-700 hover:text-white border border-emerald-200 rounded-lg text-xs font-bold transition-all min-h-[30px]"
                                                >
                                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" fill="currentColor" viewBox="0 0 24 24">
                                                      <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z"/>
                                                    </svg>
                                                    <span>WA</span>
                                                </button>
                                            )}
                                        </td>
                                    </tr>
                                );
                            })
                        )}
                    </tbody>
                </table>
            </div>

            {/* Mobile Card List View */}
            <div className="sm:hidden divide-y divide-gray-100">
                {sales.length === 0 ? (
                    <div className="p-6 text-center text-gray-400 italic text-xs">
                        Belum ada transaksi.
                    </div>
                ) : (
                    sales.slice(0, 8).map((sale) => {
                        const phone = sale.customerPhone || customers.find(c => c.name.toLowerCase() === sale.customerName?.toLowerCase())?.phone || '';
                        return (
                            <div key={sale.id} className="p-3.5 space-y-1.5 bg-white">
                                <div className="flex justify-between items-center">
                                    <span className="font-bold text-gray-800 text-sm">{sale.customerName || 'Umum'}</span>
                                    <div className="flex items-center gap-1.5">
                                        <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${
                                            sale.status === 'Lunas' ? 'bg-green-100 text-green-800' : 
                                            sale.status === 'DP' ? 'bg-yellow-100 text-yellow-800' : 'bg-red-100 text-red-800'
                                        }`}>
                                            {sale.status}
                                        </span>
                                        {onOpenWA && (
                                            <button
                                                type="button"
                                                onClick={() => onOpenWA(phone)}
                                                className="px-2 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-md text-[10px] font-bold flex items-center gap-1"
                                            >
                                                <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" fill="currentColor" viewBox="0 0 24 24">
                                                  <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z"/>
                                                </svg>
                                                WA
                                            </button>
                                        )}
                                    </div>
                                </div>
                                <div className="flex justify-between items-center text-xs text-gray-500">
                                    <span className="truncate max-w-[200px]">{sale.items[0]?.name} {sale.items.length > 1 ? `+${sale.items.length - 1} item` : ''}</span>
                                    <span className="font-bold text-gray-900 text-sm">{formatRupiah(sale.subtotal)}</span>
                                </div>
                                <div className="text-[10px] font-mono text-gray-400">ID: #{sale.id?.substring(0, 8)}</div>
                            </div>
                        );
                    })
                )}
            </div>
        </div>
      </div>

      {/* Quick Transaction Modal (Full screen on mobile) */}
      {isQuickModalOpen && (
        <div className="fixed inset-0 z-50 overflow-hidden bg-gray-900/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
            <div className="bg-white w-full max-w-full h-[100dvh] sm:h-auto sm:max-h-[92dvh] sm:max-w-4xl lg:max-w-5xl rounded-none sm:rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-fadeIn">
                 {/* Modal Header (Always Visible) */}
                 <div className="bg-white px-4 sm:px-6 py-3.5 border-b border-gray-200 flex justify-between items-center shrink-0 z-20">
                     <div className="flex items-center gap-2.5">
                        <div className="p-2 bg-blue-50 text-blue-600 rounded-xl">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                            </svg>
                        </div>
                        <div>
                            <div className="flex items-center gap-2">
                                <h3 className="text-base sm:text-lg font-bold text-gray-900">Transaksi Cepat</h3>
                                <span className="text-[10px] font-bold bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded-md">V2</span>
                            </div>
                            <p className="text-[11px] text-gray-500">Pilih kategori, atur detail, lalu tambahkan ke daftar transaksi.</p>
                        </div>
                     </div>
                     <button 
                       type="button" 
                       onClick={() => {
                         setIsCustomCategoryOpen(false);
                         setConfirmReset(false);
                         setIsQuickModalOpen(false);
                       }} 
                       className="p-2 text-gray-400 hover:text-gray-600 rounded-full hover:bg-gray-100 min-w-[44px] min-h-[44px] flex items-center justify-center"
                       title="Tutup Modal"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                     </button>
                 </div>

                 {/* Modal Body (Single Internal Scroll) */}
                 <div className="p-4 sm:p-6 overflow-y-auto overflow-x-hidden overscroll-contain flex-1 min-h-0 min-w-0 space-y-4 pb-8">
                    {/* Opsi Terpisah: Muat Template / Paket Tersimpan */}
                    {quickTemplates && quickTemplates.length > 0 && (
                      <div className="relative z-40">
                        <label className="block text-[11px] font-bold text-gray-700 mb-1.5 uppercase tracking-wider">
                          LOAD TEMPLATE / PAKET
                        </label>
                        <div className="border border-blue-100 bg-blue-50/40 rounded-xl shadow-2xs overflow-visible">
                          {/* Header Panel */}
                          <div className="w-full px-3.5 py-2 flex items-center gap-2 text-xs font-bold text-blue-700 rounded-t-xl bg-blue-50/70 border-b border-blue-100">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                            </svg>
                            <span>Gunakan Template / Paket Tersimpan ({quickTemplates.length})</span>
                          </div>

                          {/* Dropdown Selection */}
                          <div className="p-3 bg-white rounded-b-xl overflow-visible">
                            <TemplateDropdown
                              templates={quickTemplates}
                              products={products}
                              selectedTemplateId={selectedTemplateId}
                              onSelectTemplate={(tpl) => {
                                handleLoadTemplate(tpl);
                              }}
                              onClearTemplate={handleClearTemplate}
                              onDeleteTemplate={onDeleteTemplate}
                              onEditTemplate={handleStartEditTemplate}
                              hideLabel={true}
                            />
                          </div>
                        </div>
                      </div>
                    )}
                    
                    {/* 3-Step Input Flow Card */}
                    <div className="bg-white rounded-xl border border-blue-100 relative z-30 shadow-2xs divide-y divide-gray-100">
                        {/* LANGKAH 1 — PILIH PRODUK / LAYANAN */}
                        <div className="p-3.5 sm:p-4 space-y-3">
                            <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2 min-w-0">
                                    <span className="w-5 h-5 rounded-full bg-blue-600 text-white text-[11px] font-bold flex items-center justify-center shrink-0">1</span>
                                    <span className="text-[11px] font-bold text-gray-800 uppercase tracking-wider leading-tight">
                                        LANGKAH 1 — PILIH PRODUK / LAYANAN
                                    </span>
                                    {selectedCategory && (
                                        <span className="hidden sm:inline-block text-[10px] font-bold text-blue-700 bg-blue-50 border border-blue-100 px-2 py-0.5 rounded-md truncate">
                                            {selectedCategory}
                                        </span>
                                    )}
                                </div>

                                <button 
                                    type="button" 
                                    onClick={() => setIsCategoryManageOpen(true)}
                                    className="flex items-center gap-1 text-xs font-bold text-gray-700 bg-gray-50 border border-gray-200 px-2.5 py-1 rounded-lg shadow-2xs hover:bg-gray-100 transition-all shrink-0 min-h-[32px]"
                                    title="Kelola Kategori & Subkategori"
                                >
                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                    </svg>
                                    <span>Kelola</span>
                                </button>
                            </div>

                            {/* 1. Pemilihan Kategori */}
                            <CategoryDropdown
                                categories={availableCategories}
                                selectedCategory={selectedCategory}
                                onSelectCategory={handleSelectCategory}
                                onClearCategory={handleClearCategory}
                                categoryCounts={categoryCounts}
                                categoryTimestamps={categoryTimestamps}
                            />

                            {/* 2. Pemilihan Nama Produk / Layanan */}
                            <div>
                                <label className="block text-[11px] font-bold text-gray-700 mb-1 uppercase tracking-wider">
                                    NAMA PRODUK / LAYANAN
                                </label>
                                {!selectedCategory ? (
                                    <div>
                                        <input 
                                            type="text"
                                            value=""
                                            readOnly
                                            disabled
                                            placeholder="Pilih kategori terlebih dahulu untuk melihat produk / layanan"
                                            className="w-full border border-gray-200 bg-gray-100 text-gray-400 rounded-lg px-3 py-2.5 text-sm cursor-not-allowed min-h-[44px] italic"
                                        />
                                        <p className="text-[11px] text-amber-600 mt-1 flex items-center gap-1 font-medium">
                                            <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                            </svg>
                                            Pilih kategori terlebih dahulu untuk melihat produk / layanan
                                        </p>
                                    </div>
                                ) : filteredSubcategories.length === 0 ? (
                                    <div className="space-y-2">
                                        <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-800 text-xs flex items-center gap-2">
                                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 shrink-0 text-amber-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                                            </svg>
                                            <span>Belum ada produk atau layanan pada kategori ini.</span>
                                        </div>
                                        <input 
                                            type="text"
                                            value={qService}
                                            onChange={(e) => handleSubcategoryChange(e.target.value)}
                                            placeholder="Pilih atau ketik nama produk / layanan..."
                                            className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm text-gray-700 focus:ring-2 focus:ring-blue-500 outline-none min-h-[44px]"
                                        />
                                    </div>
                                ) : (
                                    <div className="space-y-2">
                                        <input 
                                            list="subcat-options"
                                            type="text"
                                            value={qService}
                                            onChange={(e) => handleSubcategoryChange(e.target.value)}
                                            placeholder="Pilih atau ketik nama produk / layanan..."
                                            className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm text-gray-700 focus:ring-2 focus:ring-blue-500 outline-none min-h-[44px]"
                                        />
                                        <datalist id="subcat-options">
                                            {filteredSubcategories.map(p => (
                                                <option key={p.id} value={p.name}>
                                                    {formatRupiah(p.price)} {p.type ? `(${p.type})` : ''}
                                                </option>
                                            ))}
                                        </datalist>

                                        {/* Quick Select Chips for Subcategories */}
                                        <div className="flex flex-wrap gap-1.5 pt-0.5">
                                            {filteredSubcategories.map(p => {
                                                const isSelected = qService.toLowerCase() === p.name.toLowerCase();
                                                return (
                                                    <button
                                                        key={p.id}
                                                        type="button"
                                                        onClick={() => handleSubcategoryChange(p.name)}
                                                        title={p.description ? `${p.name} - ${p.description}` : p.name}
                                                        className={`text-xs px-2.5 py-1.5 rounded-lg border transition-all text-left flex items-center gap-1.5 min-h-[34px] ${
                                                            isSelected
                                                                ? 'bg-blue-600 text-white border-blue-600 shadow-xs font-bold'
                                                                : 'bg-white text-gray-700 border-gray-200 hover:border-blue-300 hover:bg-blue-50/50'
                                                        }`}
                                                    >
                                                        <span>{p.name}</span>
                                                        <span className={`text-[10px] ${isSelected ? 'text-blue-100' : 'text-gray-400 font-semibold'}`}>
                                                            {formatRupiah(p.price)}
                                                        </span>
                                                        {p.type && (
                                                            <span className={`text-[9px] px-1 py-0.2 rounded font-medium ${
                                                                isSelected ? 'bg-blue-500/50 text-white' : 'bg-gray-100 text-gray-500'
                                                            }`}>
                                                                {p.type}
                                                            </span>
                                                        )}
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* LANGKAH 2 — ATUR DETAIL TRANSAKSI */}
                        <div className="p-3.5 sm:p-4 bg-gray-50/50 space-y-3">
                            <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2">
                                    <span className="w-5 h-5 rounded-full bg-blue-600 text-white text-[11px] font-bold flex items-center justify-center shrink-0">2</span>
                                    <span className="text-[11px] font-bold text-gray-800 uppercase tracking-wider">
                                        LANGKAH 2 — ATUR DETAIL TRANSAKSI
                                    </span>
                                </div>
                                {(qService || qPrice) && (
                                    <span className="text-[11px] font-bold text-blue-700 bg-blue-50 border border-blue-100 px-2 py-0.5 rounded-md">
                                        Est. {formatRupiah(Math.max(0, ((parseInt(qPrice) || 0) * (parseInt(qQty) || 1) * (parseInt(qPeople) || 1)) - (parseInt(qDiscount) || 0)))}
                                    </span>
                                )}
                            </div>

                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 items-end">
                                <div>
                                    <label
                                        className="block text-[10px] font-bold text-gray-700 mb-1 uppercase tracking-wider"
                                        title="Harga satuan per set/orang dalam Rupiah"
                                    >
                                        Harga (Rp)
                                    </label>
                                    <input 
                                        type="number" 
                                        value={qPrice}
                                        onChange={(e) => setQPrice(e.target.value)}
                                        placeholder="0" 
                                        title="Harga satuan dalam Rupiah"
                                        className="w-full border border-gray-300 bg-white rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none font-bold text-gray-800 min-h-[44px]" 
                                    />
                                </div>
                                <div>
                                    <label
                                        className="block text-[10px] font-bold text-gray-700 mb-1 uppercase tracking-wider"
                                        title="Jumlah set atau unit paket"
                                    >
                                        Jumlah (Set)
                                    </label>
                                    <input 
                                        type="number" 
                                        value={qQty}
                                        min="1"
                                        onChange={(e) => setQQty(e.target.value)}
                                        title="Jumlah set/unit item"
                                        className="w-full border border-gray-300 bg-white rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none font-semibold text-gray-800 min-h-[44px]" 
                                    />
                                </div>
                                <div>
                                    <label
                                        className="block text-[10px] font-bold text-gray-700 mb-1 uppercase tracking-wider"
                                        title="Jumlah orang pada item ini (mengalikan harga × set)"
                                    >
                                        Orang (Jumlah)
                                    </label>
                                    <input 
                                        type="number" 
                                        value={qPeople}
                                        min="1"
                                        onChange={(e) => setQPeople(e.target.value)}
                                        title="Jumlah orang untuk item ini"
                                        className="w-full border border-gray-300 bg-white rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none font-semibold text-gray-800 min-h-[44px]" 
                                    />
                                </div>
                                <div>
                                    <label
                                        className="block text-[10px] font-bold text-gray-700 mb-1 uppercase tracking-wider"
                                        title="Potongan diskon item dalam Rupiah (opsional)"
                                    >
                                        Diskon (Rp)
                                    </label>
                                    <input 
                                        type="number" 
                                        value={qDiscount}
                                        onChange={(e) => setQDiscount(e.target.value)}
                                        placeholder="0" 
                                        title="Potongan harga item dalam Rupiah"
                                        className="w-full border border-gray-300 bg-white rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none font-semibold text-gray-800 min-h-[44px]" 
                                    />
                                </div>
                            </div>
                        </div>

                        {/* LANGKAH 3 — TAMBAHKAN ITEM */}
                        <div className="p-3.5 sm:p-4 rounded-b-xl space-y-2">
                            <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2">
                                    <span className="w-5 h-5 rounded-full bg-blue-600 text-white text-[11px] font-bold flex items-center justify-center shrink-0">3</span>
                                    <span className="text-[11px] font-bold text-gray-800 uppercase tracking-wider">
                                        LANGKAH 3 — TAMBAHKAN ITEM
                                    </span>
                                </div>
                                {itemAddedFeedback && (
                                    <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md animate-fadeIn">
                                        ✓ Ditambahkan ke daftar
                                    </span>
                                )}
                            </div>
                            <button 
                                type="button"
                                onClick={handleAddItem}
                                className="w-full py-3 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 active:scale-[0.99] text-white font-bold rounded-xl text-xs sm:text-sm transition-all min-h-[44px] shadow-sm shadow-blue-200 flex items-center justify-center gap-1.5"
                            >
                                <span>+ Tambahkan ke Daftar Transaksi</span>
                            </button>
                        </div>
                    </div>
                    
                    {/* Fitur: Custom Kategori Sementara -> Langsung Masuk Daftar Item Transaksi */}
                    <div className={`bg-white rounded-xl border border-gray-200 shadow-2xs relative z-10 transition-all ${isCustomCategoryOpen ? 'p-3.5 space-y-2' : 'p-3'}`}>
                        <div className="flex items-center justify-between gap-2">
                            <label 
                                className="text-[11px] font-bold text-gray-700 uppercase tracking-wider flex items-center gap-1.5 cursor-pointer select-none"
                                onClick={() => setIsCustomCategoryOpen(!isCustomCategoryOpen)}
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-blue-600 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                                </svg>
                                <span>CUSTOM KATEGORI SEMENTARA (ITEM BARU)</span>
                            </label>
                            <button
                                type="button"
                                onClick={() => setIsCustomCategoryOpen(!isCustomCategoryOpen)}
                                className="text-[11px] font-bold text-gray-600 hover:text-gray-900 bg-gray-100 hover:bg-gray-200 px-2.5 py-1 rounded-lg transition-colors flex items-center gap-1 shrink-0 min-h-[30px]"
                                title={isCustomCategoryOpen ? "Sembunyikan panel" : "Tampilkan panel"}
                            >
                                <span>{isCustomCategoryOpen ? '▲ Hide' : '▼ Show'}</span>
                            </button>
                        </div>

                        {isCustomCategoryOpen && (
                            <>
                                <p className="text-[10px] text-gray-400 font-medium -mt-0.5">
                                    Langsung masuk daftar item (Jml: 1, Org: 1, Rp0) • Tidak permanen
                                </p>
                                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-0.5">
                                    <input 
                                        type="text"
                                        value={customCategoryName}
                                        onChange={(e) => setCustomCategoryName(e.target.value)}
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter') {
                                                e.preventDefault();
                                                handleAddCustomCategory();
                                            }
                                        }}
                                        placeholder="Masukkan nama kategori..."
                                        className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-xs sm:text-sm text-gray-800 placeholder-gray-400 focus:ring-2 focus:ring-blue-500 outline-none min-h-[44px]"
                                    />
                                    <button
                                        type="button"
                                        onClick={handleAddCustomCategory}
                                        className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg text-xs sm:text-sm transition-colors min-h-[44px] shrink-0 flex items-center justify-center gap-1.5 shadow-xs"
                                    >
                                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                                        </svg>
                                        <span>OK / Buat Kategori</span>
                                    </button>
                                </div>
                            </>
                        )}
                    </div>

                    {/* Items Table & Mobile Cards */}
                    <div>
                        <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center gap-2 flex-wrap">
                                <h4 className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">Daftar Item Transaksi</h4>
                                {selectedTemplateId && (
                                    <span className="inline-flex items-center gap-1.5 text-[10px] font-bold text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-md">
                                        <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
                                        Template Aktif: {quickTemplates.find(t => t.id === selectedTemplateId)?.name || 'Tersimpan'}
                                    </span>
                                )}
                            </div>
                            {qItems.length > 0 && (
                                <span className="text-[10px] bg-blue-50 text-blue-600 font-bold px-2 py-0.5 rounded-full border border-blue-100">
                                    {qItems.length} item
                                </span>
                            )}
                        </div>

                        {qItems.length === 0 ? (
                            <div className="text-center py-6 px-4 border border-dashed border-gray-300 rounded-xl bg-gray-50 space-y-1">
                                <p className="text-xs font-bold text-gray-600">Belum ada item transaksi.</p>
                                <p className="text-[11px] text-gray-400">Pilih kategori dan produk terlebih dahulu, kemudian tambahkan ke daftar transaksi.</p>
                            </div>
                        ) : (
                            <div className="border border-gray-200 rounded-xl overflow-hidden bg-white shadow-2xs">
                                {/* Desktop & Tablet Table View with safe horizontal scroll */}
                                <div className="hidden sm:block overflow-x-auto pb-1">
                                    <table className="w-full min-w-[760px] text-xs sm:text-sm border-collapse">
                                        <thead className="bg-gray-50 text-[10px] text-gray-500 uppercase border-b border-gray-200">
                                            <tr>
                                                <th className="px-3 py-3 text-left font-bold min-w-[180px]">Produk / Layanan</th>
                                                <th className="px-2.5 py-3 text-right font-bold min-w-[110px]">Harga</th>
                                                <th className="px-2 py-3 text-center font-bold min-w-[68px]">Set</th>
                                                <th className="px-2 py-3 text-center font-bold min-w-[68px]">Org</th>
                                                <th className="px-2.5 py-3 text-right font-bold min-w-[95px]">Diskon</th>
                                                <th className="px-3 py-3 text-right font-bold min-w-[110px]">Subtotal</th>
                                                <th className="px-2.5 py-3 text-center font-bold min-w-[140px]">Aksi</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-gray-100">
                                            {qItems.map((item) => (
                                                <DashboardItemRow
                                                    key={item.id}
                                                    item={item}
                                                    onUpdate={handleUpdateItem}
                                                    onRemove={handleRemoveItem}
                                                />
                                            ))}
                                        </tbody>
                                    </table>
                                </div>

                                {/* Desktop & Tablet Summary Block (Outside horizontal scroll so always aligned & visible) */}
                                <div className="hidden sm:block bg-gray-50 border-t-2 border-gray-200 px-4 py-3 space-y-2">
                                    <div className="flex justify-between items-center text-xs">
                                        <span className="text-gray-600 uppercase font-bold tracking-wider">Subtotal</span>
                                        <span className="text-gray-900 font-bold tabular-nums">{formatRupiah(calculateSubtotal())}</span>
                                    </div>
                                    <div className="flex justify-between items-center text-xs">
                                        <span className="text-gray-600 uppercase font-bold tracking-wider">Kali Orang (Grup)</span>
                                        <input 
                                            type="number" 
                                            min="1"
                                            value={trxPeopleCount}
                                            onChange={(e) => setTrxPeopleCount(e.target.value)}
                                            className="w-20 border border-blue-300 bg-white rounded-lg px-2.5 py-1 text-right text-xs font-bold text-blue-700 focus:ring-2 focus:ring-blue-500 outline-none min-h-[34px]"
                                            title="Jumlah orang dalam grup"
                                        />
                                    </div>
                                    <div className="flex justify-between items-center bg-blue-50 border border-blue-100 px-3 py-2.5 rounded-xl">
                                        <span className="text-blue-900 text-xs font-bold uppercase tracking-wider">Grand Total</span>
                                        <span className="text-blue-700 text-base font-bold tabular-nums">{formatRupiah(calculateGrandTotal())}</span>
                                    </div>
                                </div>

                                {/* Mobile Card View */}
                                <div className="block sm:hidden p-3 space-y-2.5">
                                    <div className="space-y-2">
                                        {qItems.map((item) => (
                                            <DashboardItemMobileCard
                                                key={item.id}
                                                item={item}
                                                onUpdate={handleUpdateItem}
                                                onRemove={handleRemoveItem}
                                            />
                                        ))}
                                    </div>

                                    {/* Mobile Summary Box */}
                                    <div className="pt-2.5 space-y-2 border-t border-gray-200 bg-gray-50/90 -mx-3 -mb-3 p-3 rounded-b-xl">
                                        <div className="flex justify-between items-center text-xs">
                                            <span className="font-bold text-gray-500 uppercase text-[10px]">Subtotal:</span>
                                            <span className="font-bold text-gray-800">{formatRupiah(calculateSubtotal())}</span>
                                        </div>
                                        <div className="flex justify-between items-center text-xs">
                                            <span className="font-bold text-gray-500 uppercase text-[10px]">Kali Orang (Grup):</span>
                                            <input 
                                                type="number" 
                                                min="1"
                                                value={trxPeopleCount}
                                                onChange={(e) => setTrxPeopleCount(e.target.value)}
                                                className="w-16 border border-blue-300 bg-white rounded-lg px-2 py-1 text-right text-xs font-bold text-blue-700 outline-none"
                                                title="Jumlah orang dalam grup"
                                            />
                                        </div>
                                        <div className="flex justify-between items-center text-sm pt-2 border-t border-gray-200 font-bold bg-blue-50 p-2 rounded-lg">
                                            <span className="text-blue-900 uppercase text-xs">Grand Total:</span>
                                            <span className="text-blue-700 text-base">{formatRupiah(calculateGrandTotal())}</span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Catatan Transaksi Section */}
                    <div className="bg-white p-3.5 rounded-xl border border-gray-200 shadow-2xs space-y-2">
                        <div className="flex items-center justify-between">
                            <label className="text-[11px] font-bold text-gray-700 uppercase tracking-wider flex items-center gap-1.5">
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                </svg>
                                CATATAN TRANSAKSI (OPSIONAL)
                            </label>
                            <span className={`text-[10px] font-semibold ${transactionNote.length >= 1000 ? 'text-red-600 font-bold' : 'text-gray-400'}`}>
                                {transactionNote.length}/1.000
                            </span>
                        </div>
                        <textarea
                            value={transactionNote}
                            onChange={(e) => setTransactionNote(e.target.value)}
                            maxLength={1000}
                            rows={2}
                            placeholder="Tuliskan catatan untuk seluruh transaksi di sini..."
                            className="w-full border border-gray-300 rounded-lg p-2.5 text-xs sm:text-sm text-gray-800 placeholder-gray-400 focus:ring-2 focus:ring-blue-500 outline-none transition-all resize-y min-h-[58px]"
                        />
                    </div>

                    {/* Detail Pelanggan Section */}
                    {(() => {
                        const cleanPhoneNum = qPhone.replace(/\D/g, '');
                        const matchedCust = cleanPhoneNum ? customers.find(c => c.phone && c.phone.replace(/\D/g, '') === cleanPhoneNum) : null;
                        const isNewContactNum = cleanPhoneNum.length >= 8 && !matchedCust;

                        return (
                            <div className="bg-blue-50/50 p-3.5 rounded-xl border border-blue-100 space-y-3">
                                <div className="flex items-center justify-between flex-wrap gap-2">
                                    <label className="block text-[11px] font-bold text-gray-700 uppercase tracking-wider flex items-center gap-1.5">
                                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                                        </svg>
                                        DETAIL PELANGGAN (OPSIONAL)
                                    </label>
                                    {isNewContactNum && (
                                        <span className="text-[10px] font-bold bg-amber-100 text-amber-800 px-2.5 py-1 rounded-full flex items-center gap-1 shadow-xs border border-amber-200">
                                            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse"></span>
                                            Kontak Baru (Belum Tersimpan)
                                        </span>
                                    )}
                                    {matchedCust && (
                                        <span className="text-[10px] font-bold bg-green-100 text-green-800 px-2.5 py-1 rounded-full flex items-center gap-1 border border-green-200">
                                            ✓ Terhubung: {matchedCust.name}
                                        </span>
                                    )}
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 relative">
                                    {/* Field Nomor Kontak */}
                                    <div>
                                        <label className="block text-[10px] font-bold text-gray-500 mb-1">Nomor Kontak / HP</label>
                                        <input 
                                            type="text" 
                                            value={qPhone}
                                            onChange={handlePhoneChange}
                                            onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
                                            placeholder="Contoh: 081234567890" 
                                            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none bg-white min-h-[42px]" 
                                            autoComplete="off"
                                        />
                                    </div>

                                    {/* Field Nama Pelanggan */}
                                    <div className="relative">
                                        <label className="block text-[10px] font-bold text-gray-500 mb-1 flex items-center justify-between">
                                            <span>Nama Pelanggan</span>
                                            {showNamePrompt && !qName && (
                                                <span className="text-red-600 font-bold text-[10px] animate-pulse">* Wajib diisi</span>
                                            )}
                                        </label>
                                        <input 
                                            ref={nameInputRef}
                                            type="text" 
                                            value={qName}
                                            onChange={handleNameChange}
                                            onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
                                            placeholder="Masukkan nama pelanggan" 
                                            className={`w-full border rounded-lg px-3 py-2 text-sm outline-none bg-white min-h-[42px] transition-all ${
                                                showNamePrompt && !qName 
                                                    ? 'border-red-500 ring-2 ring-red-200 bg-red-50/20' 
                                                    : 'border-gray-300 focus:ring-2 focus:ring-blue-500'
                                            }`}
                                            autoComplete="off"
                                        />
                                    </div>

                                    {/* Suggestions Dropdown */}
                                    {showSuggestions && (
                                        <div className="absolute z-30 w-full bg-white border border-gray-200 rounded-xl shadow-xl mt-1 max-h-40 overflow-y-auto bottom-full mb-1">
                                            <div className="text-[10px] font-bold text-gray-400 px-3 py-1 bg-gray-50 uppercase">Pilih Pelanggan Tersimpan</div>
                                            {filteredCustomers.map((c) => (
                                                <div
                                                    key={c.id}
                                                    onClick={() => selectCustomer(c)}
                                                    className="px-3 py-2.5 hover:bg-blue-50 cursor-pointer border-b border-gray-50 last:border-0 min-h-[40px] flex justify-between items-center"
                                                >
                                                    <div className="font-medium text-gray-800 text-xs">{c.name}</div>
                                                    <div className="text-[11px] text-gray-500 font-mono">{c.phone}</div>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>

                                {isNewContactNum && (
                                    <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200/80 p-2 rounded-lg flex items-center gap-1.5 font-medium">
                                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 shrink-0 text-amber-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                        </svg>
                                        Nomor kontak ini belum tersimpan. Masukkan <strong className="font-bold underline">Nama Pelanggan</strong> di atas agar tersimpan otomatis ke daftar pelanggan saat transaksi diproses.
                                    </p>
                                )}
                            </div>
                        );
                    })()}
                 </div>

                 {/* Modal Footer (Sticky / Fixed with Solid Background) */}
                 <div className="bg-white px-4 sm:px-6 py-3.5 border-t border-gray-200 shrink-0 sticky bottom-0 z-30 shadow-[0_-4px_12px_rgba(0,0,0,0.04)] flex flex-col gap-2.5">
                    {confirmReset && (
                        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 bg-red-50 border border-red-200 rounded-xl px-3 py-2.5 animate-fadeIn">
                            <span className="text-xs font-bold text-red-800">
                                Yakin ingin mereset semua data &amp; daftar item transaksi ini?
                            </span>
                            <div className="flex gap-2 shrink-0">
                                <button
                                    type="button"
                                    onClick={() => setConfirmReset(false)}
                                    className="px-3 py-1.5 bg-white border border-gray-300 text-gray-700 rounded-lg text-xs font-bold hover:bg-gray-100 min-h-[36px]"
                                >
                                    Batal
                                </button>
                                <button
                                    type="button"
                                    onClick={handleReset}
                                    className="px-3.5 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-bold min-h-[36px]"
                                >
                                    Ya, Reset
                                </button>
                            </div>
                        </div>
                    )}

                    <div className="flex flex-col sm:flex-row gap-2.5 sm:items-center">
                    {!showSaveTemplate && !isEditingTemplate && (
                        <div className="flex flex-wrap gap-2 w-full sm:w-auto items-center">
                            <button 
                                type="button"
                                onClick={() => {
                                    const hasData = qItems.length > 0 || Boolean(qName.trim()) || Boolean(qPhone.trim()) || Boolean(transactionNote.trim()) || Boolean(qService.trim()) || Boolean(qPrice.trim()) || Boolean(selectedCategory);
                                    if (hasData) {
                                        setConfirmReset(true);
                                    } else {
                                        handleReset();
                                    }
                                }}
                                className="py-2.5 px-4 border border-gray-300 bg-white hover:bg-gray-100 active:bg-gray-200 rounded-xl text-xs font-bold text-gray-700 transition-colors min-h-[44px] shadow-2xs"
                            >
                                Reset
                            </button>

                            {/* Tombol Update Template (jika ada template yang sedang dipilih) */}
                            {selectedTemplateId && (
                                <button
                                    type="button"
                                    onClick={handleOpenUpdateTemplate}
                                    className="py-2.5 px-3.5 bg-amber-50 border border-amber-300 rounded-xl text-xs font-bold text-amber-800 hover:bg-amber-100 active:bg-amber-200 transition-colors min-h-[44px] flex items-center justify-center gap-1.5 shadow-2xs"
                                    title={`Perbarui template "${quickTemplates.find(t => t.id === selectedTemplateId)?.name || ''}"`}
                                >
                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-amber-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                    </svg>
                                    <span>Update Template</span>
                                </button>
                            )}

                            {/* Tombol + Buat Template Baru (tersedia jika ada item di daftar transaksi) */}
                            {qItems.length > 0 && (
                                <button
                                    type="button"
                                    onClick={handleOpenCreateTemplate}
                                    className="py-2.5 px-3.5 bg-emerald-50 border border-emerald-300 rounded-xl text-xs font-bold text-emerald-800 hover:bg-emerald-100 active:bg-emerald-200 transition-colors min-h-[44px] flex items-center justify-center gap-1.5 shadow-2xs"
                                    title="Simpan item transaksi saat ini sebagai template baru"
                                >
                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                                    </svg>
                                    <span>Buat Template Baru</span>
                                </button>
                            )}
                        </div>
                    )}

                    {/* Mode Form: Update Template */}
                    {isEditingTemplate && (
                        <div className="flex-1 flex flex-col sm:flex-row gap-2 items-stretch sm:items-center bg-amber-50/80 p-2 sm:p-2.5 rounded-xl border border-amber-300 animate-fadeIn">
                            <div className="flex items-center gap-1.5 px-1 text-[11px] font-bold text-amber-800 shrink-0">
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-amber-600 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                </svg>
                                <span>Update Template:</span>
                            </div>
                            <input
                                type="text"
                                value={templateName}
                                onChange={(e) => setTemplateName(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                        e.preventDefault();
                                        handleUpdateTemplate();
                                    }
                                }}
                                placeholder="Nama template..."
                                className="flex-1 border border-amber-300 bg-white rounded-lg px-3 py-2 text-xs focus:ring-2 focus:ring-amber-500 outline-none min-h-[40px] text-gray-800"
                                autoFocus
                            />
                            <div className="flex gap-2 shrink-0">
                                <button
                                    type="button"
                                    onClick={handleUpdateTemplate}
                                    disabled={!templateName.trim() || qItems.length === 0}
                                    className="flex-1 sm:flex-none px-4 py-2 bg-amber-600 hover:bg-amber-700 active:bg-amber-800 text-white rounded-lg text-xs font-bold disabled:opacity-50 min-h-[40px] transition-colors shadow-2xs"
                                >
                                    Update Template
                                </button>
                                <button
                                    type="button"
                                    onClick={handleCancelTemplateMode}
                                    className="px-3.5 py-2 border border-gray-300 bg-white hover:bg-gray-100 text-gray-600 rounded-lg text-xs font-bold min-h-[40px] transition-colors"
                                >
                                    Batal
                                </button>
                            </div>
                        </div>
                    )}

                    {/* Mode Form: Buat Template Baru */}
                    {showSaveTemplate && (
                        <div className="flex-1 flex flex-col sm:flex-row gap-2 items-stretch sm:items-center bg-emerald-50/80 p-2 sm:p-2.5 rounded-xl border border-emerald-300 animate-fadeIn">
                            <div className="flex items-center gap-1.5 px-1 text-[11px] font-bold text-emerald-800 shrink-0">
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-emerald-600 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                                </svg>
                                <span>Buat Template Baru:</span>
                            </div>
                            <input
                                type="text"
                                value={templateName}
                                onChange={(e) => setTemplateName(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                        e.preventDefault();
                                        handleSaveCurrentTemplate();
                                    }
                                }}
                                placeholder="Masukkan nama template baru (cth: Paket Wisuda A)..."
                                className="flex-1 border border-emerald-300 bg-white rounded-lg px-3 py-2 text-xs focus:ring-2 focus:ring-emerald-500 outline-none min-h-[40px] text-gray-800"
                                autoFocus
                            />
                            <div className="flex gap-2 shrink-0">
                                <button
                                    type="button"
                                    onClick={handleSaveCurrentTemplate}
                                    disabled={!templateName.trim() || qItems.length === 0}
                                    className="flex-1 sm:flex-none px-4 py-2 bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white rounded-lg text-xs font-bold disabled:opacity-50 min-h-[40px] transition-colors shadow-2xs"
                                >
                                    Simpan Template Baru
                                </button>
                                <button
                                    type="button"
                                    onClick={handleCancelTemplateMode}
                                    className="px-3.5 py-2 border border-gray-300 bg-white hover:bg-gray-100 text-gray-600 rounded-lg text-xs font-bold min-h-[40px] transition-colors"
                                >
                                    Batal
                                </button>
                            </div>
                        </div>
                    )}

                    {!showSaveTemplate && !isEditingTemplate && (
                        <div className="flex-1 flex gap-3 justify-between sm:justify-end items-center">
                            {qItems.length > 0 && (
                                <div className="text-left sm:text-right">
                                    <span className="block text-[10px] font-bold text-gray-500 uppercase">Total</span>
                                    <span className="text-sm font-bold text-blue-700">{formatRupiah(calculateGrandTotal())}</span>
                                </div>
                            )}
                            <button 
                                type="button"
                                onClick={handleQuickSubmit}
                                disabled={isProcessing || qItems.length === 0}
                                className={`flex-1 sm:flex-none px-6 py-3 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white rounded-xl text-xs sm:text-sm font-bold transition-all shadow-lg shadow-blue-200 min-h-[44px] ${isProcessing || qItems.length === 0 ? 'opacity-70 cursor-not-allowed shadow-none' : ''}`}
                            >
                                {isProcessing ? 'Menyimpan...' : 'Proses Transaksi'}
                            </button>
                        </div>
                    )}
                    </div>
                </div>
            </div>
        </div>
      )}

      {/* Pop-up Input Nama Pelanggan Sebelum Proses Transaksi */}
      {isQuickModalOpen && isCustomerNamePopupOpen && (
        <div className="fixed inset-0 z-[60] bg-gray-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl border border-gray-100 overflow-hidden animate-fadeIn">
            <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between bg-white">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-blue-50 text-blue-600 rounded-xl">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                </div>
                <div>
                  <h4 className="text-sm sm:text-base font-bold text-gray-900">Masukkan Nama Pelanggan</h4>
                  <p className="text-[11px] text-gray-500">Nama pelanggan wajib diisi sebelum transaksi diproses.</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsCustomerNamePopupOpen(false);
                  setPopupNameError('');
                }}
                className="p-1.5 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100 min-w-[36px] min-h-[36px] flex items-center justify-center"
                title="Tutup"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <form onSubmit={handlePopupContinueSubmit} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">
                  Nama Pelanggan <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={popupCustomerName}
                  onChange={(e) => {
                    setPopupCustomerName(e.target.value);
                    if (popupNameError && e.target.value.trim()) {
                      setPopupNameError('');
                    }
                  }}
                  placeholder="Masukkan nama pelanggan..."
                  autoFocus
                  className={`w-full border rounded-xl px-3.5 py-2.5 text-sm outline-none transition-all min-h-[44px] ${
                    popupNameError
                      ? 'border-red-500 ring-2 ring-red-100 bg-red-50/20'
                      : 'border-gray-300 focus:ring-2 focus:ring-blue-500 bg-white'
                  }`}
                />
                {popupNameError && (
                  <p className="text-xs text-red-600 font-semibold mt-1.5">{popupNameError}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">
                  Nomor Kontak / HP <span className="text-gray-400 font-normal">(opsional)</span>
                </label>
                <input
                  type="text"
                  value={popupCustomerPhone}
                  onChange={(e) => setPopupCustomerPhone(e.target.value)}
                  placeholder="Contoh: 081234567890"
                  className="w-full border border-gray-300 rounded-xl px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 outline-none bg-white min-h-[44px]"
                />
              </div>

              <div className="flex flex-col-reverse sm:flex-row gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsCustomerNamePopupOpen(false);
                    setPopupNameError('');
                  }}
                  className="w-full sm:w-auto px-4 py-2.5 border border-gray-300 bg-white hover:bg-gray-100 text-gray-700 rounded-xl text-xs sm:text-sm font-bold transition-colors min-h-[44px]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isProcessing}
                  className="w-full sm:flex-1 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white rounded-xl text-xs sm:text-sm font-bold transition-all shadow-md shadow-blue-200 min-h-[44px] disabled:opacity-60"
                >
                  {isProcessing ? 'Menyimpan...' : 'Lanjutkan Proses Transaksi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Proses Pencetakan Nota Modal */}
      {printReceiptSale && (
        <div className="fixed inset-0 z-[70] overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
            <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-fadeIn border border-gray-100">
                 {/* Modal Header */}
                 <div className="bg-gradient-to-r from-blue-600 to-indigo-700 px-5 py-4 text-white flex justify-between items-center shrink-0">
                    <div className="flex items-center gap-2.5">
                        <div className="p-2 bg-white/10 rounded-xl">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                            </svg>
                        </div>
                        <div>
                            <h3 className="text-base font-bold leading-tight">Proses Pencetakan Nota</h3>
                            <p className="text-xs text-blue-100">Transaksi Berhasil Disimpan</p>
                        </div>
                    </div>
                    <button 
                      type="button" 
                      onClick={() => setPrintReceiptSale(null)} 
                      className="p-1.5 text-white/80 hover:text-white hover:bg-white/10 rounded-full transition-colors"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                 </div>

                 {/* Status Badge */}
                 <div className="bg-green-50 border-b border-green-100 px-5 py-2.5 flex items-center justify-between text-xs font-semibold text-green-800">
                     <span className="flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-green-500 animate-ping"></span>
                        Status: {printReceiptSale.status} ({printReceiptSale.paymentMethod})
                     </span>
                     <span className="font-mono text-green-700">ID: {printReceiptSale.id?.slice(0, 8)}</span>
                 </div>

                  {/* Receipt Thermal Preview */}
                  <div className="p-4 bg-gray-100 flex-1 overflow-y-auto overflow-x-auto max-h-[60vh] sm:max-h-[65vh] flex justify-center items-start scroll-smooth">
                      <div id="receipt-thermal-preview" className="receipt-preview bg-white shadow-sm border border-gray-200 p-4 my-2 shrink-0 rounded-xl text-gray-900" style={{width: '100%', maxWidth: '340px'}}>
                           <style dangerouslySetInnerHTML={{__html: getReceiptStyles(storeConfig || STORE_INFO).replace(/body/g, '.receipt-preview')}} />
                           <div dangerouslySetInnerHTML={{__html: getReceiptContent(printReceiptSale, storeConfig || STORE_INFO)}} />
                      </div>
                  </div>

                  {/* Feedback Banner */}
                  {downloadFeedback && (
                      <div className={`mx-4 mt-2 p-2.5 rounded-xl text-xs font-semibold flex items-center justify-between ${
                          downloadFeedback.type === 'success' 
                              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' 
                              : 'bg-red-50 text-red-800 border border-red-200'
                      }`}>
                          <span className="flex items-center gap-1.5">
                              <span>{downloadFeedback.type === 'success' ? '✓' : '✕'}</span>
                              <span>{downloadFeedback.text}</span>
                          </span>
                          <button 
                              type="button" 
                              onClick={() => setDownloadFeedback(null)}
                              className="text-gray-400 hover:text-gray-700 ml-2 font-bold px-1.5"
                          >
                              ✕
                          </button>
                      </div>
                  )}

                  {/* Action Buttons */}
                  <div className="bg-white p-4 border-t border-gray-100 space-y-2 shrink-0">
                      <div className="grid grid-cols-2 gap-2">
                          <button 
                             type="button" 
                             onClick={() => {
                                 if (onPrintReceipt) {
                                     onPrintReceipt(printReceiptSale);
                                 } else {
                                     printReceipt(printReceiptSale, storeConfig || STORE_INFO);
                                 }
                             }} 
                             className="flex-1 inline-flex justify-center items-center gap-1.5 px-3 py-2.5 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white rounded-xl text-xs font-bold transition-all shadow-sm active:scale-95 min-h-[42px] cursor-pointer select-none"
                          >
                             <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                             </svg>
                             Cetak Nota
                          </button>

                          <button 
                             type="button" 
                             disabled={isDownloadingJpg}
                             onClick={handleDownloadReceiptJpg}
                             className="flex-1 inline-flex justify-center items-center gap-1.5 px-3 py-2.5 bg-gray-100 hover:bg-gray-200 active:bg-gray-300 disabled:bg-gray-200 disabled:cursor-not-allowed text-gray-800 border border-gray-300 rounded-xl text-xs font-bold transition-all active:scale-95 min-h-[42px] cursor-pointer select-none"
                          >
                             {isDownloadingJpg ? (
                                 <>
                                     <svg className="animate-spin h-4 w-4 text-gray-700" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                         <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                         <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                     </svg>
                                     Memproses JPG...
                                 </>
                             ) : (
                                 <>
                                     <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                         <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                                     </svg>
                                     Download JPG
                                 </>
                             )}
                          </button>
                      </div>

                      <button 
                         type="button" 
                         onClick={() => handleSendWhatsApp(printReceiptSale)} 
                         className="w-full inline-flex justify-center items-center gap-1.5 px-3 py-2.5 bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white rounded-xl text-xs font-bold transition-all shadow-xs active:scale-95 min-h-[42px] cursor-pointer select-none"
                      >
                         <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24">
                             <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981z"/>
                         </svg>
                         Kirim Struk via WhatsApp {printReceiptSale.customerPhone ? `(${printReceiptSale.customerPhone})` : ''}
                      </button>

                     {/* Tombol Selalu Buka dengan Aplikasi */}
                     <div className="pt-1">
                       <button 
                          type="button" 
                          disabled={!printReceiptSale || isExportingJpg}
                          onClick={handleAlwaysOpenWithApp}
                          className="w-full inline-flex justify-center items-center gap-1.5 px-3 py-2.5 bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 disabled:bg-gray-300 disabled:cursor-not-allowed text-white rounded-xl text-xs font-bold transition-all shadow-xs active:scale-95 min-h-[42px] cursor-pointer select-none"
                       >
                          {isExportingJpg ? (
                              <>
                                  <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                  </svg>
                                  Mengekspor & Memproses JPG...
                              </>
                          ) : (
                              <>
                                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                                  </svg>
                                  Selalu Buka dengan Aplikasi
                              </>
                          )}
                       </button>

                       {savedDefaultApp && (
                           <div className="flex items-center justify-between px-1 pt-1.5 text-[11px] text-gray-500">
                               <span>App Default: <strong className="text-gray-700">{getAppNameById(savedDefaultApp)}</strong></span>
                               <button 
                                  type="button" 
                                  onClick={handleResetDefaultApp}
                                  className="text-indigo-600 hover:underline font-semibold"
                               >
                                  [Ubah Default]
                               </button>
                           </div>
                       )}
                     </div>

                     <button 
                        type="button" 
                        onClick={() => setPrintReceiptSale(null)} 
                        className="w-full text-center py-2 text-xs font-bold text-gray-500 hover:text-gray-800 transition-colors"
                     >
                        Selesai / Transaksi Baru
                     </button>
                 </div>
            </div>
        </div>
      )}

      {/* Dialog Modal: Buka Dengan (Open With) */}
      {isOpenWithModalOpen && exportedJpgData && (
        <div className="fixed inset-0 z-[80] overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
            <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-fadeIn border border-gray-100">
                {/* Modal Header */}
                <div className="bg-gradient-to-r from-slate-800 to-indigo-900 px-5 py-4 text-white flex justify-between items-center shrink-0">
                    <div className="flex items-center gap-2.5">
                        <div className="p-2 bg-white/10 rounded-xl">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                            </svg>
                        </div>
                        <div>
                            <h3 className="text-base font-bold leading-tight">Buka dengan Aplikasi Pencetak Nota</h3>
                            <p className="text-xs text-slate-300">Berkas nota: <span className="font-mono text-white">{exportedJpgData.filename}</span></p>
                        </div>
                    </div>
                    <button 
                      type="button" 
                      onClick={() => setIsOpenWithModalOpen(false)} 
                      className="p-1.5 text-white/80 hover:text-white hover:bg-white/10 rounded-full transition-colors"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                {/* Content */}
                <div className="p-5 space-y-4 max-h-[60vh] overflow-y-auto">
                    <p className="text-xs text-gray-600 font-medium">
                        Pilih aplikasi pencetakan nota atau tujuan pembukaan berkas JPG transaksi ini:
                    </p>

                    {/* Apps List */}
                    <div className="space-y-2">
                        {APP_OPTIONS.map((app) => (
                            <label 
                              key={app.id} 
                              className={`flex items-start gap-3 p-3 rounded-xl border transition-all cursor-pointer ${
                                selectedAppId === app.id 
                                  ? 'border-indigo-600 bg-indigo-50/60 ring-2 ring-indigo-500/20' 
                                  : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                              }`}
                            >
                                <input 
                                  type="radio" 
                                  name="open_with_app_option" 
                                  value={app.id} 
                                  checked={selectedAppId === app.id} 
                                  onChange={() => setSelectedAppId(app.id)} 
                                  className="mt-0.5 text-indigo-600 focus:ring-indigo-500 h-4 w-4"
                                />
                                <div className="flex-1 min-w-0">
                                    <div className="text-xs font-bold text-gray-800">{app.name}</div>
                                    <div className="text-[11px] text-gray-500 mt-0.5 leading-snug">{app.description}</div>
                                </div>
                            </label>
                        ))}
                    </div>

                    {/* Checkbox: Selalu gunakan aplikasi ini */}
                    <div className="pt-3 border-t border-gray-100">
                        <label className="flex items-center gap-2.5 cursor-pointer text-xs font-semibold text-gray-800 select-none">
                            <input 
                              type="checkbox" 
                              checked={alwaysUseApp} 
                              onChange={(e) => setAlwaysUseApp(e.target.checked)} 
                              className="rounded text-indigo-600 focus:ring-indigo-500 h-4 w-4"
                            />
                            Selalu gunakan aplikasi ini saat menekan tombol Buka dengan Aplikasi
                        </label>
                    </div>
                </div>

                {/* Footer */}
                <div className="bg-gray-50 p-4 border-t border-gray-100 flex gap-2 justify-end shrink-0">
                    <button 
                      type="button" 
                      onClick={() => setIsOpenWithModalOpen(false)} 
                      className="px-4 py-2.5 bg-white border border-gray-300 hover:bg-gray-100 text-gray-700 rounded-xl text-xs font-bold transition-all"
                    >
                        Batal
                    </button>
                    <button 
                      type="button" 
                      onClick={handleConfirmOpenWith} 
                      className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm active:scale-95"
                    >
                        Buka di Aplikasi
                    </button>
                </div>
            </div>
        </div>
      )}
      {/* Modal Kelola Kategori & Subkategori */}
      {isCategoryManageOpen && (
        <CategoryManagementModal
          isOpen={isCategoryManageOpen}
          onClose={() => setIsCategoryManageOpen(false)}
          categories={availableCategories}
          products={products}
          categoryCounts={categoryCounts}
          onAddCategory={handleAddNewCategory}
          onEditCategory={handleEditCategory}
          onDeleteCategory={handleDeleteCategory}
          onAddSubcategory={handleAddSubcategory}
          onEditSubcategory={handleEditSubcategory}
          onDeleteSubcategory={handleDeleteSubcategory}
          selectedCategory={selectedCategory}
          onSelectCategory={(cat) => handleSelectCategory(cat)}
          quickTemplates={quickTemplates}
          activeTransactionCategories={Array.from(new Set([...qItems.map(i => i.category || ''), selectedCategory].filter(Boolean)))}
        />
      )}

      {/* Modal Cetak Bluetooth & Panduan */}
      {isBluetoothModalOpen && bluetoothTargetSale && (
        <BluetoothPrintModal
          sale={bluetoothTargetSale}
          storeConfig={storeConfig || STORE_INFO}
          isOpen={isBluetoothModalOpen}
          onClose={() => {
            setIsBluetoothModalOpen(false);
            setBluetoothTargetSale(null);
          }}
          elementId="receipt-thermal-preview"
        />
      )}
    </div>
  );

};

export default Dashboard;