
import React, { useState, useEffect } from 'react';
import { Product, CartItem, Sale, Customer, StoreConfig, QuickTransactionTemplate } from '../types';
import { formatRupiah } from '../utils/formatter';
import { printReceipt, downloadReceiptAsJpg } from '../utils/printer';
import TemplateDropdown from './TemplateDropdown';

interface CartItemCardProps {
  item: CartItem;
  index: number;
  onUpdateItem: (index: number, updates: Partial<CartItem>) => void;
  onRemoveItem: (index: number) => void;
}

const CartItemCard: React.FC<CartItemCardProps> = ({ item, index, onUpdateItem, onRemoveItem }) => {
  const [editingField, setEditingField] = useState<'qty' | 'people' | 'price' | null>(null);
  const [tempValue, setTempValue] = useState<string>('');

  const startEdit = (field: 'qty' | 'people' | 'price', currentVal: number) => {
    setEditingField(field);
    setTempValue(currentVal.toString());
  };

  const handleCommitEdit = () => {
    if (!editingField) return;

    let parsed = parseInt(tempValue.replace(/\D/g, ''));
    if (isNaN(parsed)) {
      if (editingField === 'qty') parsed = item.qty || 1;
      else if (editingField === 'people') parsed = item.people ?? 0;
      else if (editingField === 'price') parsed = item.price || 0;
    }

    if (editingField === 'qty') {
      const val = Math.max(1, parsed);
      onUpdateItem(index, { qty: val });
    } else if (editingField === 'people') {
      const val = Math.max(0, parsed);
      onUpdateItem(index, { people: val });
    } else if (editingField === 'price') {
      const val = Math.max(0, parsed);
      onUpdateItem(index, { price: val });
    }

    setEditingField(null);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleCommitEdit();
    } else if (e.key === 'Escape') {
      setEditingField(null);
    }
  };

  const multiplier = (item.people && item.people > 0) ? item.people : 1;
  const itemTotal = (item.price * item.qty * multiplier) - (item.discount || 0);

  return (
    <div className="bg-white p-3 rounded-xl border border-gray-200 shadow-xs relative group animate-fadeIn transition-all hover:border-blue-300">
      <button 
        type="button"
        onClick={() => onRemoveItem(index)}
        className="absolute top-2 right-2 text-gray-400 hover:text-red-500 hover:bg-red-50 p-1.5 rounded-lg transition-colors min-w-[32px] min-h-[32px] flex items-center justify-center"
        aria-label="Hapus item"
        title="Hapus item"
      >
         <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>

      <div className="font-bold text-gray-800 text-sm pr-8 leading-snug">{item.name}</div>
      {item.note && (
        <div className="text-[11px] text-gray-500 italic mt-0.5">{item.note}</div>
      )}

      {/* Editable Fields */}
      <div className="mt-2 pt-2 border-t border-gray-100 flex flex-wrap items-center justify-between gap-1.5">
        <div className="flex items-center gap-1.5 flex-wrap">
          {/* JML */}
          <div className="inline-flex items-center gap-1 bg-gray-50 hover:bg-blue-50/80 border border-gray-200 hover:border-blue-300 rounded-lg px-2 py-1 transition-all">
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider select-none">JML:</span>
            {editingField === 'qty' ? (
              <input
                type="number"
                min="1"
                autoFocus
                value={tempValue}
                onChange={(e) => setTempValue(e.target.value)}
                onBlur={handleCommitEdit}
                onKeyDown={handleKeyDown}
                className="w-12 bg-white border border-blue-500 rounded px-1 py-0.5 text-center font-black text-xs text-blue-700 outline-none shadow-xs"
              />
            ) : (
              <button
                type="button"
                onClick={() => startEdit('qty', item.qty)}
                className="font-black text-xs text-gray-800 hover:text-blue-600 outline-none px-0.5"
                title="Klik untuk edit Jumlah (JML)"
              >
                {item.qty}
              </button>
            )}
          </div>

          {/* ORG */}
          <div className="inline-flex items-center gap-1 bg-gray-50 hover:bg-blue-50/80 border border-gray-200 hover:border-blue-300 rounded-lg px-2 py-1 transition-all">
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider select-none">ORG:</span>
            {editingField === 'people' ? (
              <input
                type="number"
                min="0"
                autoFocus
                value={tempValue}
                onChange={(e) => setTempValue(e.target.value)}
                onBlur={handleCommitEdit}
                onKeyDown={handleKeyDown}
                className="w-12 bg-white border border-blue-500 rounded px-1 py-0.5 text-center font-black text-xs text-blue-700 outline-none shadow-xs"
              />
            ) : (
              <button
                type="button"
                onClick={() => startEdit('people', item.people ?? 0)}
                className="font-black text-xs text-gray-800 hover:text-blue-600 outline-none px-0.5"
                title="Klik untuk edit Jumlah Orang (ORG)"
              >
                {item.people ?? 0}
              </button>
            )}
          </div>

          {/* HARGA */}
          <div className="inline-flex items-center gap-1 bg-gray-50 hover:bg-blue-50/80 border border-gray-200 hover:border-blue-300 rounded-lg px-2 py-1 transition-all">
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider select-none">@</span>
            {editingField === 'price' ? (
              <input
                type="number"
                min="0"
                autoFocus
                value={tempValue}
                onChange={(e) => setTempValue(e.target.value)}
                onBlur={handleCommitEdit}
                onKeyDown={handleKeyDown}
                className="w-20 bg-white border border-blue-500 rounded px-1 py-0.5 text-right font-black text-xs text-blue-700 outline-none shadow-xs"
              />
            ) : (
              <button
                type="button"
                onClick={() => startEdit('price', item.price)}
                className="font-black text-xs text-gray-800 hover:text-blue-600 outline-none px-0.5"
                title="Klik untuk edit Harga"
              >
                {formatRupiah(item.price)}
              </button>
            )}
          </div>
        </div>

        {/* Subtotal Item */}
        <div className="text-right ml-auto">
          <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">Total</span>
          <span className="font-black text-gray-900 text-sm">{formatRupiah(itemTotal)}</span>
        </div>
      </div>
    </div>
  );
};

interface ManualPOSProps {
  products: Product[];
  customers: Customer[];
  storeConfig: StoreConfig;
  quickTemplates?: QuickTransactionTemplate[];
  onDeleteTemplate?: (id: string) => void;
  onAddCustomer: (customer: Customer) => void;
  onAddProduct: (product: Product) => void;
  onSaveSale: (saleData: Omit<Sale, 'id' | 'createdAt'>) => Promise<Sale | null>;
  onPrintReceipt?: (sale: Sale) => void;
  onDownloadJpg?: (sale: Sale) => void;
  isProcessing: boolean;
}

const ManualPOS: React.FC<ManualPOSProps> = ({ 
  products, 
  customers, 
  storeConfig, 
  quickTemplates = [], 
  onDeleteTemplate, 
  onAddCustomer, 
  onAddProduct, 
  onSaveSale, 
  onPrintReceipt,
  onDownloadJpg,
  isProcessing 
}) => {
  // Customer State
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const customerNameInputRef = React.useRef<HTMLInputElement>(null);
  
  // Template State
  const [selectedTemplateId, setSelectedTemplateId] = useState<string | null>(null);

  // Autocomplete State
  const [phoneSuggestions, setPhoneSuggestions] = useState<Customer[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  // Item Form State
  const [selectedCatalogId, setSelectedCatalogId] = useState('');
  const [formCategory, setFormCategory] = useState('Jasa');
  const [formName, setFormName] = useState('');
  const [formNote, setFormNote] = useState('');
  const [formPrice, setFormPrice] = useState<string>('');
  const [formQty, setFormQty] = useState<string>('1');
  const [formPeople, setFormPeople] = useState<string>('0'); // New: Siswa
  const [formDiscount, setFormDiscount] = useState<string>('0');

  // Cart State
  const [cart, setCart] = useState<CartItem[]>([]);

  // Payment State
  const [paymentStatus, setPaymentStatus] = useState<'Lunas' | 'DP'>('Lunas');
  const [paymentMethod, setPaymentMethod] = useState('Cash / Tunai');
  const [amountPaid, setAmountPaid] = useState<string>('');
  const [saleNote, setSaleNote] = useState('');

  // Derived State: Filter products by category (excluding inactive)
  const filteredProducts = products.filter(p => p.isActive !== false && p.category === formCategory);

  // Handlers
  const handleLoadTemplate = (template: QuickTransactionTemplate) => {
    const syncedItems: CartItem[] = template.items.map(item => {
      const product = products.find(p => p.name.toLowerCase() === item.name.toLowerCase());
      return {
        id: product ? product.id : `manual-${Date.now()}-${Math.random()}`,
        name: item.name,
        price: product ? product.price : item.price,
        category: 'Paket',
        qty: item.qty || 1,
        people: item.people || 0,
        discount: item.discount || 0
      };
    });

    setCart(syncedItems);
    setSelectedTemplateId(template.id);
  };

  const handleClearTemplate = () => {
    setSelectedTemplateId(null);
    setCart([]);
  };

  const handleCategoryChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setFormCategory(e.target.value);
    setFormName('');
    setFormPrice('');
    setSelectedCatalogId('');
  };

  const handleFormNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setFormName(val);
    
    // Auto-fill price if it matches a product in the current category
    const match = filteredProducts.find(p => p.name.toLowerCase() === val.toLowerCase());
    if (match) {
        setFormPrice(match.price.toString());
        setSelectedCatalogId(match.id);
    } else {
        setSelectedCatalogId('');
    }
  };

  const handleAddItem = () => {
    if (!formName || !formPrice) {
      alert("Nama layanan dan harga harus diisi");
      return;
    }

    const price = parseInt(formPrice.replace(/\D/g, '')) || 0;
    const qty = parseInt(formQty) || 1;
    const people = parseInt(formPeople) || 0;
    const discount = parseInt(formDiscount.replace(/\D/g, '')) || 0;

    const newItem: CartItem = {
      id: selectedCatalogId || `manual-${Date.now()}`,
      name: formName,
      price: price,
      category: formCategory,
      qty: qty,
      people: people, // Siswa
      note: formNote,
      discount: discount
    };

    setCart([...cart, newItem]);

    // Reset Form
    setFormName('');
    setFormNote('');
    setFormPrice('');
    setFormQty('1');
    setFormPeople('0'); // Reset Siswa
    setFormDiscount('0');
    setSelectedCatalogId('');
  };

  const handleSaveNewProduct = () => {
    if (!formName || !formPrice) {
        alert("Isi Nama Layanan dan Harga terlebih dahulu untuk menyimpannya sebagai produk baru.");
        return;
    }
    
    const price = parseInt(formPrice.replace(/\D/g, '')) || 0;
    
    const newProduct: Product = {
        id: `prod-${Date.now()}`,
        name: formName,
        price: price,
        category: formCategory,
        type: 'Jasa',
        description: formNote
    };
    
    onAddProduct(newProduct);
    alert(`Produk "${formName}" berhasil disimpan ke katalog!`);
  };

  const handleUpdateItem = (index: number, updates: Partial<CartItem>) => {
    setCart(prevCart => {
      const newCart = [...prevCart];
      newCart[index] = { ...newCart[index], ...updates };
      return newCart;
    });
  };

  const handleRemoveItem = (index: number) => {
    const newCart = [...cart];
    newCart.splice(index, 1);
    setCart(newCart);
  };

  const handleProcessPayment = async (action: 'print' | 'jpg') => {
    if (cart.length === 0) {
      alert("Keranjang masih kosong");
      return;
    }

    const phoneVal = customerPhone.trim();
    let nameVal = customerName.trim();

    // Check if nameVal was typed as digits
    const isNameDigitsOnly = /^[0-9+\-\s()]+$/.test(nameVal) && nameVal.replace(/\D/g, '').length >= 8;
    const effectivePhone = phoneVal || (isNameDigitsOnly ? nameVal : '');
    if (isNameDigitsOnly && nameVal === effectivePhone) {
      nameVal = '';
    }

    const cleanPhone = effectivePhone.replace(/\D/g, '');
    const existingCust = cleanPhone 
      ? customers.find(c => c.phone && c.phone.replace(/\D/g, '') === cleanPhone)
      : null;

    // RULE: If contact number provided but customer is not saved yet, require customer name
    if (effectivePhone && !existingCust) {
      if (!nameVal || nameVal === 'Pelanggan Umum' || nameVal === effectivePhone) {
        alert(`Nomor kontak (${effectivePhone}) belum tersimpan sebagai data pelanggan. Silakan isi Nama Lengkap terlebih dahulu.`);
        if (customerNameInputRef.current) {
          customerNameInputRef.current.focus();
        }
        return;
      }
    }

    // Auto save new customer to Customer list
    if (effectivePhone && !existingCust && nameVal && nameVal !== 'Pelanggan Umum') {
      onAddCustomer({
        id: `cust-${Date.now()}`,
        name: nameVal,
        phone: effectivePhone
      });
    }

    const finalCustomerName = nameVal || 'Pelanggan Umum';

    const paid = parseInt(amountPaid.replace(/\D/g, '')) || 0;
    const finalPaid = (paymentStatus === 'Lunas' && !amountPaid) ? grandTotal : paid;

    const saleData: Omit<Sale, 'id' | 'createdAt'> = {
      customerName: finalCustomerName,
      customerPhone: effectivePhone || '',
      items: cart,
      subtotal,
      discountTotal: totalDiscount,
      total: grandTotal,
      paymentMethod,
      amountPaid: finalPaid,
      status: paymentStatus,
      note: saleNote
    };

    const savedSale = await onSaveSale(saleData);
    
    if (savedSale) {
        if (action === 'print') {
            if (onPrintReceipt) {
                onPrintReceipt(savedSale);
            } else {
                printReceipt(savedSale, storeConfig);
            }
        } else if (action === 'jpg') {
            if (onDownloadJpg) {
                onDownloadJpg(savedSale);
            } else {
                downloadReceiptAsJpg(savedSale, storeConfig);
            }
        }
        setCart([]);
        setAmountPaid('');
        setPaymentStatus('Lunas');
        setSaleNote('');
        setCustomerName('');
        setCustomerPhone('');
    }
  };

  const handleSelectCustomer = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const custId = e.target.value;
    if (custId === "") {
        setCustomerName('');
        setCustomerPhone('');
        return;
    }
    const customer = customers.find(c => c.id === custId);
    if (customer) {
        setCustomerName(customer.name);
        setCustomerPhone(customer.phone);
    }
  };

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setCustomerPhone(val);
    if (val && val.length >= 3) {
      const matches = customers.filter(c => 
        c.phone.includes(val) || c.phone.replace(/\D/g, '').includes(val)
      );
      setPhoneSuggestions(matches);
      setShowSuggestions(matches.length > 0);
    } else {
      setShowSuggestions(false);
    }
  };

  // Calculation includes Siswa (people) as multiplier if > 0
  const subtotal = cart.reduce((acc, item) => {
    const multiplier = (item.people && item.people > 0) ? item.people : 1;
    return acc + (item.price * item.qty * multiplier);
  }, 0);
  
  const totalDiscount = cart.reduce((acc, item) => acc + (item.discount || 0), 0);
  const grandTotal = subtotal - totalDiscount;

  return (
    <div className="max-w-[1600px] mx-auto p-3 sm:p-6 lg:p-8 pb-20 lg:pb-8">
      <div className="mb-4 sm:mb-6">
        <h1 className="text-xl sm:text-2xl font-bold text-gray-800">Transaksi Manual</h1>
        <p className="text-xs sm:text-sm text-gray-500">Masukkan detail transaksi secara manual.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6">
        
        <div className="lg:col-span-8 space-y-5 sm:space-y-6">
          {/* Detail Pelanggan */}
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
            <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-gray-100 flex justify-between items-center flex-wrap gap-2">
              <h2 className="font-semibold text-gray-800 flex items-center gap-2 text-sm sm:text-base">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
                Detail Pelanggan
              </h2>
              <div className="relative">
                 <select 
                    onChange={handleSelectCustomer}
                    className="text-xs sm:text-sm text-blue-600 hover:text-blue-700 bg-blue-50/50 hover:bg-blue-50 px-2.5 py-1.5 rounded-lg outline-none cursor-pointer appearance-none pr-6 text-right font-medium min-h-[38px]"
                    defaultValue=""
                 >
                    <option value="" disabled hidden>Pilih dari Kontak...</option>
                    <option value="">(Reset Form)</option>
                    {customers.map(c => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                 </select>
              </div>
            </div>
            <div className="p-4 sm:p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-500 mb-1">Nama Lengkap</label>
                  <input 
                    ref={customerNameInputRef}
                    type="text" 
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Contoh: Budi Santoso" 
                    className="w-full border border-gray-200 bg-gray-50/30 rounded-lg px-3 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all min-h-[44px]" 
                  />
                </div>
                <div className="relative">
                  <label className="block text-xs font-bold text-gray-500 mb-1">Kontak / HP</label>
                  <input 
                    type="text" 
                    value={customerPhone}
                    onChange={handlePhoneChange}
                    onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
                    placeholder="Contoh: 0812-3456-7890" 
                    className="w-full border border-gray-200 bg-gray-50/30 rounded-lg px-3 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all min-h-[44px]" 
                  />
                  {showSuggestions && (
                    <div className="absolute z-10 w-full bg-white border border-gray-200 rounded-lg shadow-xl mt-1 max-h-48 overflow-y-auto">
                        <div className="text-[10px] uppercase font-bold text-gray-400 px-3 py-1 bg-gray-50">Saran Kontak</div>
                        {phoneSuggestions.map((c) => (
                          <div
                            key={c.id}
                            onClick={() => { setCustomerName(c.name); setCustomerPhone(c.phone); setShowSuggestions(false); }}
                            className="px-3 py-2.5 hover:bg-blue-50 cursor-pointer border-b border-gray-50 last:border-0 min-h-[44px] flex flex-col justify-center"
                          >
                             <div className="font-medium text-gray-800 text-sm">{c.phone}</div>
                             <div className="text-xs text-gray-500">{c.name}</div>
                          </div>
                        ))}
                    </div>
                  )}
                </div>
              </div>
              <div className="mt-4 flex justify-end">
                <button 
                  type="button"
                  onClick={() => {
                    if (!customerName || !customerPhone) { alert("Nama dan Kontak harus diisi."); return; }
                    onAddCustomer({ id: `cust-${Date.now()}`, name: customerName, phone: customerPhone });
                    alert("Kontak disimpan!");
                  }}
                  className="text-xs flex items-center justify-center gap-1.5 text-blue-600 border border-blue-200 hover:bg-blue-50 active:bg-blue-100 rounded-lg px-4 py-2.5 transition-colors font-bold uppercase tracking-wider min-h-[44px]"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4" />
                  </svg>
                  Simpan sebagai Kontak
                </button>
              </div>
            </div>
          </div>

          {/* Tambah Item */}
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
             <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-gray-100 flex justify-between items-center flex-wrap gap-2 bg-gray-50/50">
              <h2 className="font-semibold text-gray-800 flex items-center gap-2 text-sm sm:text-base">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                </svg>
                Tambah Item
              </h2>
              <button 
                  type="button"
                  onClick={handleSaveNewProduct}
                  className="text-[10px] bg-white border border-blue-200 text-blue-600 px-3 py-2 rounded-lg hover:bg-blue-50 transition-colors shadow-sm font-bold uppercase tracking-wider min-h-[38px]"
                >
                  + Simpan Layanan Baru ke Katalog
              </button>
            </div>
            
            <div className="p-4 sm:p-6 space-y-4">
              {/* Load Template / Paket Select Menu */}
              {quickTemplates && quickTemplates.length > 0 && (
                <div className="pb-3 border-b border-gray-100 dark:border-gray-700">
                  <TemplateDropdown
                    templates={quickTemplates}
                    products={products}
                    selectedTemplateId={selectedTemplateId}
                    onSelectTemplate={handleLoadTemplate}
                    onClearTemplate={handleClearTemplate}
                    onDeleteTemplate={onDeleteTemplate}
                  />
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                 <div>
                  <label className="block text-xs font-bold text-gray-500 mb-1">Kategori</label>
                  <select 
                    value={formCategory}
                    onChange={handleCategoryChange}
                    className="w-full border border-gray-200 bg-gray-50/30 rounded-lg px-3 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all min-h-[44px]"
                  >
                    <option value="Jasa">Jasa</option>
                    <option value="Cetak pas foto">Cetak pas foto</option>
                    <option value="Cetak size R">Cetak size R</option>
                    <option value="Figura">Figura</option>
                    <option value="Paket">Paket</option>
                    <option value="Lainnya">Lainnya</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 mb-1">Nama Layanan / Item</label>
                  <input 
                    list="product-list"
                    type="text" 
                    value={formName}
                    onChange={handleFormNameChange}
                    placeholder="Pilih atau ketik layanan..." 
                    className="w-full border border-gray-200 bg-gray-50/30 rounded-lg px-3 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 outline-none font-medium transition-all min-h-[44px]" 
                  />
                  <datalist id="product-list">
                    {filteredProducts.map(p => (
                      <option key={p.id} value={p.name}>{formatRupiah(p.price)}</option>
                    ))}
                  </datalist>
                </div>
              </div>

              <div>
                  <label className="block text-xs font-bold text-gray-500 mb-1">Catatan / Keterangan (Opsional)</label>
                  <input 
                    type="text" 
                    value={formNote}
                    onChange={(e) => setFormNote(e.target.value)}
                    placeholder="Contoh: Termasuk 3 pose, background putih" 
                    className="w-full border border-gray-200 bg-gray-50/30 rounded-lg px-3 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all min-h-[44px]" 
                  />
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
                 <div>
                  <label className="block text-xs font-bold text-gray-500 mb-1">Harga (Rp)</label>
                  <input 
                    type="number" 
                    value={formPrice}
                    onChange={(e) => setFormPrice(e.target.value)}
                    placeholder="0" 
                    className="w-full border border-gray-200 bg-gray-50/30 rounded-lg px-3 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 outline-none font-bold text-gray-800 transition-all min-h-[44px]" 
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 mb-1">Jml</label>
                  <input 
                    type="number" 
                    value={formQty}
                    onChange={(e) => setFormQty(e.target.value)}
                    min="1"
                    className="w-full border border-gray-200 bg-gray-50/30 rounded-lg px-3 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all min-h-[44px]" 
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 mb-1">Siswa</label>
                  <input 
                    type="number" 
                    value={formPeople}
                    onChange={(e) => setFormPeople(e.target.value)}
                    min="0"
                    className="w-full border border-gray-200 bg-gray-50/30 rounded-lg px-3 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all min-h-[44px]" 
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 mb-1">Diskon (Rp)</label>
                  <input 
                    type="number" 
                    value={formDiscount}
                    onChange={(e) => setFormDiscount(e.target.value)}
                    placeholder="0" 
                    className="w-full border border-gray-200 bg-gray-50/30 rounded-lg px-3 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all min-h-[44px]" 
                  />
                </div>
              </div>

              <div className="pt-2">
                <button 
                    type="button"
                    onClick={handleAddItem}
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3.5 rounded-xl transition-all flex items-center justify-center gap-2 shadow-lg shadow-blue-100 active:scale-[0.98] min-h-[48px]"
                >
                    <span className="text-xl">+</span> Tambah ke Pesanan
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Sidebar Pesanan */}
        <div className="lg:col-span-4 flex flex-col gap-4">
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm flex flex-col h-full overflow-hidden sticky top-4">
            <div className="p-4 border-b border-gray-100 flex items-center gap-2">
               <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
               </svg>
               <h2 className="font-bold text-gray-800 text-sm sm:text-base">Pesanan Saat Ini</h2>
            </div>
            
            <div className="p-2 px-4">
                <div className="text-[10px] text-gray-400 uppercase font-black tracking-widest">{customerName || 'nama pelanggan...'}</div>
            </div>

            <div className="flex-1 overflow-y-auto min-h-[200px] max-h-[300px] lg:max-h-none p-4 bg-gray-50/50">
              {cart.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-gray-300 space-y-3 min-h-[200px]">
                    <div className="w-14 h-14 bg-gray-100 rounded-2xl flex items-center justify-center">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-7 w-7 opacity-20" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                        </svg>
                    </div>
                  <div className="text-xs font-bold text-gray-300 uppercase">Belum ada item ditambahkan</div>
                </div>
              ) : (
                <div className="space-y-3">
                  {cart.map((item, idx) => (
                    <CartItemCard
                      key={`${item.id}-${idx}`}
                      item={item}
                      index={idx}
                      onUpdateItem={handleUpdateItem}
                      onRemoveItem={handleRemoveItem}
                    />
                  ))}
                </div>
              )}
            </div>

            <div className="p-4 sm:p-5 border-t border-gray-200 bg-white shadow-[0_-4px_10px_-4px_rgba(0,0,0,0.05)]">
               <div className="mb-4">
                  <label className="block text-[10px] font-black text-gray-400 mb-1.5 uppercase tracking-widest">CATATAN TRANSAKSI</label>
                  <textarea 
                    value={saleNote}
                    onChange={(e) => setSaleNote(e.target.value)}
                    placeholder="Tambahkan catatan..."
                    className="w-full border border-gray-200 rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-blue-500 outline-none resize-none bg-gray-50/50"
                    rows={2}
                  />
               </div>

               <div className="space-y-1.5 mb-5 text-sm">
                 <div className="flex justify-between text-gray-500 font-medium">
                   <span>Subtotal</span>
                   <span>{formatRupiah(subtotal)}</span>
                 </div>
                 <div className="flex justify-between text-red-500 font-medium">
                   <span>Diskon</span>
                   <span>{totalDiscount > 0 ? `-${formatRupiah(totalDiscount)}` : formatRupiah(0)}</span>
                 </div>
                 <div className="flex justify-between items-end pt-3 mt-2 border-t border-dashed border-gray-200">
                   <span className="font-black text-lg text-gray-800 uppercase tracking-tighter">Total</span>
                   <span className="font-black text-2xl text-gray-900">{formatRupiah(grandTotal)}</span>
                 </div>
               </div>

               <div className="space-y-4">
                 <div className="flex bg-gray-100 p-1.5 rounded-xl">
                   <button type="button" onClick={() => setPaymentStatus('Lunas')} className={`flex-1 text-[11px] font-black uppercase tracking-wider py-2.5 rounded-lg transition-all min-h-[40px] ${paymentStatus === 'Lunas' ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-400'}`}>Lunas</button>
                   <button type="button" onClick={() => setPaymentStatus('DP')} className={`flex-1 text-[11px] font-black uppercase tracking-wider py-2.5 rounded-lg transition-all min-h-[40px] ${paymentStatus === 'DP' ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-400'}`}>DP</button>
                 </div>

                 <div className="grid grid-cols-2 gap-3">
                    <div>
                       <label className="block text-[10px] font-black text-gray-400 mb-1.5 uppercase tracking-widest">METODE BAYAR</label>
                       <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)} className="w-full border border-gray-200 rounded-lg px-2 py-2.5 text-xs outline-none font-bold text-gray-700 bg-gray-50/30 min-h-[44px]">
                         <option>Cash / Tunai</option>
                         <option>Transfer Bank</option>
                         <option>QRIS</option>
                       </select>
                    </div>
                    <div>
                        <label className="block text-[10px] font-black text-gray-400 mb-1.5 uppercase tracking-widest">JUMLAH DIBAYAR</label>
                        <input type="text" value={amountPaid} onChange={(e) => setAmountPaid(e.target.value)} placeholder={formatRupiah(0)} className="w-full border border-gray-200 rounded-lg px-2 py-2.5 text-xs outline-none font-black text-right text-gray-900 bg-gray-50/30 min-h-[44px]" />
                    </div>
                 </div>

                 <div className="flex gap-2 pt-2">
                    <button 
                      type="button"
                      onClick={() => handleProcessPayment('print')}
                      disabled={isProcessing || cart.length === 0}
                      className="flex-1 font-black py-3.5 rounded-xl bg-gray-900 text-white hover:bg-gray-800 transition-all disabled:opacity-50 text-xs uppercase tracking-widest shadow-xl active:scale-[0.98] min-h-[48px]"
                    >
                      {isProcessing ? 'Memproses...' : (paymentStatus === 'DP' ? 'Simpan & Cetak' : 'Bayar Lunas')}
                    </button>
                    <button 
                      type="button"
                      onClick={() => handleProcessPayment('jpg')}
                      disabled={isProcessing || cart.length === 0}
                      className="bg-blue-600 text-white rounded-xl hover:bg-blue-700 shadow-lg flex items-center justify-center w-12 sm:w-14 min-h-[48px] min-w-[48px] disabled:opacity-50 active:scale-[0.98]"
                      title="Download Gambar"
                    >
                       <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                    </button>
                 </div>
               </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

};

export default ManualPOS;
