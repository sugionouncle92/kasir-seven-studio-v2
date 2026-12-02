import React, { useState, useEffect } from 'react';
import { StoreConfig, CategoryReceiptCode } from '../types';

interface SettingsManagementProps {
  config: StoreConfig;
  categoryCodes?: CategoryReceiptCode[];
  onSave: (newConfig: StoreConfig) => void;
  onSaveCategoryCode?: (codeConfig: CategoryReceiptCode) => Promise<void>;
  onDeleteCategoryCode?: (code: string) => Promise<void>;
  isProcessing?: boolean;
}

const SettingsManagement: React.FC<SettingsManagementProps> = ({ 
  config, 
  categoryCodes = [], 
  onSave, 
  onSaveCategoryCode, 
  onDeleteCategoryCode, 
  isProcessing = false 
}) => {
  const [activeTab, setActiveTab] = useState<'general' | 'numbering'>('general');
  const [formData, setFormData] = useState<StoreConfig>(config);
  const [isSaved, setIsSaved] = useState(false);

  // Form State for Category Code Management
  const [isCodeModalOpen, setIsCodeModalOpen] = useState(false);
  const [editingCode, setEditingCode] = useState<CategoryReceiptCode | null>(null);
  const [catNameInput, setCatNameInput] = useState('');
  const [catCodeInput, setCatCodeInput] = useState('');
  const [catLastNumInput, setCatLastNumInput] = useState<number>(0);

  useEffect(() => {
    setFormData(config);
  }, [config]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    setFormData(prev => ({ 
        ...prev, 
        [name]: (type === 'number' || type === 'range') ? parseInt(value) || 0 : value 
    }));
  };

  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
        if (file.size > 500 * 1024) { // 500KB limit
            alert("Ukuran file terlalu besar. Maksimal 500KB.");
            return;
        }
        const reader = new FileReader();
        reader.onloadend = () => {
            setFormData(prev => ({ ...prev, logoUrl: reader.result as string }));
        };
        reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSave(formData);
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 3000);
  };

  // Category Code Handlers
  const handleOpenAddCodeModal = () => {
    setEditingCode(null);
    setCatNameInput('');
    setCatCodeInput('');
    setCatLastNumInput(0);
    setIsCodeModalOpen(true);
  };

  const handleOpenEditCodeModal = (item: CategoryReceiptCode) => {
    setEditingCode(item);
    setCatNameInput(item.categoryName);
    setCatCodeInput(item.code);
    setCatLastNumInput(item.lastNumber || 0);
    setIsCodeModalOpen(true);
  };

  const handleSaveCodeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catNameInput.trim() || !catCodeInput.trim()) {
      alert("Nama Kategori dan Kode Nota wajib diisi");
      return;
    }

    const code = catCodeInput.trim().toUpperCase();
    if (onSaveCategoryCode) {
      await onSaveCategoryCode({
        id: code,
        categoryName: catNameInput.trim(),
        code: code,
        lastNumber: catLastNumInput || 0
      });
    }

    setIsCodeModalOpen(false);
  };

  const handleDeleteCode = async (code: string) => {
    if (window.confirm(`Hapus aturan kode nota "${code}"?`)) {
      if (onDeleteCategoryCode) {
        await onDeleteCategoryCode(code);
      }
    }
  };

  // Mock date for preview
  const previewDate = new Date().toLocaleString('id-ID', {
    day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
  });

  const fontOptions = [
    { label: 'Courier New (Klasik)', value: "'Courier New', Courier, monospace" },
    { label: 'Consolas (Modern)', value: "Consolas, 'Lucida Console', monospace" },
    { label: 'Lucida Console', value: "'Lucida Console', Monaco, monospace" },
    { label: 'Arial (Sans-Serif)', value: "Arial, Helvetica, sans-serif" },
    { label: 'Times New Roman (Serif)', value: "'Times New Roman', Times, serif" },
  ];

  const fontSize = formData.receiptFontSize || 12;
  const titleSize = formData.receiptTitleFontSize || (fontSize + 4);
  const totalSize = fontSize + 2;
  const smallSize = Math.max(8, fontSize - 2);

  return (
    <div className="p-3 sm:p-6 md:p-8 h-full max-h-full flex flex-col bg-gray-50/30 overflow-hidden sm:overflow-y-auto pb-20 sm:pb-8">
       {/* Header */}
       <div className="mb-4 sm:mb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-gray-800">Pengaturan & System</h1>
            <p className="text-xs sm:text-sm text-gray-500 mt-0.5">Kelola desain struk, penomoran nota otomatis, dan konfigurasi toko.</p>
          </div>

          {/* Navigation Tabs */}
          <div className="flex bg-gray-200/80 p-1 rounded-xl self-start sm:self-auto border border-gray-300/50">
            <button
              type="button"
              onClick={() => setActiveTab('general')}
              className={`px-3.5 py-2 text-xs font-bold rounded-lg transition-all min-h-[40px] flex items-center gap-2 ${
                activeTab === 'general' ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
              </svg>
              Desain Nota & Toko
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('numbering')}
              className={`px-3.5 py-2 text-xs font-bold rounded-lg transition-all min-h-[40px] flex items-center gap-2 ${
                activeTab === 'numbering' ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 20l4-16m2 16l4-16M6 9h14M4 15h14" />
              </svg>
              Penomoran Nota
            </button>
          </div>
       </div>

       {/* TAB 1: Desain Nota & General Settings */}
       {activeTab === 'general' && (
         <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden animate-fadeIn flex flex-col flex-1 min-h-0 sm:min-h-fit">
           {/* Fixed Header of Desain Nota & Umum Panel */}
           <div className="p-4 sm:p-5 border-b border-gray-100 flex gap-3 sm:gap-4 items-center shrink-0 bg-white z-10">
              <div className="p-2.5 sm:p-3 bg-blue-50 text-blue-600 rounded-xl shrink-0">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 sm:h-6 sm:w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                </svg>
              </div>
              <div>
                <h2 className="text-base sm:text-lg font-bold text-gray-800">Desain Nota & Umum</h2>
                <p className="text-xs sm:text-sm text-gray-500">Sesuaikan informasi toko, logo, dan pratinjau hasil cetak struk.</p>
              </div>
           </div>

           {/* Dedicated Scrollable Panel Content */}
           <form onSubmit={handleSubmit} className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-6 pr-2 sm:pr-4 pb-20 sm:pb-24 space-y-6 scroll-smooth touch-pan-y scrollbar-thin">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">
                
                {/* Form Input Section */}
                <div className="lg:col-span-7 space-y-4 sm:space-y-5">
                  
                  {/* Logo Upload */}
                  <div>
                      <div className="flex justify-between items-center mb-2">
                          <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider">Logo Toko (Opsional)</label>
                      </div>
                      
                      <div className="flex flex-col sm:flex-row gap-4 items-start">
                           {/* Existing Logo Preview & Upload Button */}
                          <div className="flex items-center gap-4">
                              {formData.logoUrl && (
                                  <div className="w-16 h-16 border border-gray-200 rounded-xl overflow-hidden flex items-center justify-center bg-gray-50 relative group shrink-0 p-1">
                                      <img src={formData.logoUrl} alt="Logo" className="max-w-full max-h-full object-contain" />
                                      <button 
                                          type="button"
                                          onClick={() => setFormData(prev => ({...prev, logoUrl: ''}))}
                                          className="absolute inset-0 bg-black/50 text-white opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity rounded-xl min-h-[44px]"
                                      >
                                          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                                              <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                                          </svg>
                                      </button>
                                  </div>
                              )}
                              <div className="flex flex-col gap-1.5">
                                  <div className="flex flex-wrap items-center gap-2">
                                      <label className="cursor-pointer bg-white border border-gray-300 hover:bg-gray-50 text-gray-700 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-colors shadow-sm inline-flex items-center justify-center min-h-[44px]">
                                          Upload Logo Custom
                                          <input type="file" accept="image/*" className="hidden" onChange={handleLogoChange} />
                                      </label>
                                      {formData.logoUrl !== '/logo.png' && (
                                          <button
                                              type="button"
                                              onClick={() => setFormData(prev => ({ ...prev, logoUrl: '/logo.png' }))}
                                              className="bg-blue-50 border border-blue-200 hover:bg-blue-100 text-blue-700 px-3 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-colors shadow-xs inline-flex items-center justify-center min-h-[44px]"
                                          >
                                              Gunakan Logo Resmi
                                          </button>
                                      )}
                                  </div>
                                  <p className="text-[10px] text-gray-400">Format PNG/JPG transparan. Rekomendasi: Logo Resmi Kasir Studio Foto.</p>
                              </div>
                          </div>

                           {/* Add Size Control if logo exists */}
                          {formData.logoUrl && (
                              <div className="w-full sm:flex-1 bg-gray-50 p-3 rounded-xl border border-gray-100">
                                  <label className="block text-xs font-medium text-gray-500 mb-2">Ukuran Logo: {formData.logoWidth || 80}px</label>
                                  <div className="flex items-center gap-2">
                                       <input 
                                          type="range" 
                                          name="logoWidth" 
                                          min="40" 
                                          max="200" 
                                          step="10"
                                          value={formData.logoWidth || 80} 
                                          onChange={handleChange}
                                          className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                                      />
                                  </div>
                                  <div className="flex justify-between text-[10px] text-gray-400 mt-1">
                                      <span>Kecil</span>
                                      <span>Besar</span>
                                  </div>
                              </div>
                          )}
                      </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">Nama Studio / Toko</label>
                    <input 
                      type="text" 
                      name="name" 
                      value={formData.name} 
                      onChange={handleChange} 
                      className="w-full border border-gray-300 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-blue-500 outline-none font-semibold min-h-[44px]" 
                      placeholder="Nama Studio"
                      required 
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">Alamat Lengkap</label>
                    <textarea 
                      name="address" 
                      value={formData.address} 
                      onChange={handleChange} 
                      className="w-full border border-gray-300 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-blue-500 outline-none font-semibold min-h-[44px] resize-none" 
                      rows={2} 
                      placeholder="Alamat Studio"
                      required 
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">Nomor Telepon / WhatsApp</label>
                    <input 
                      type="text" 
                      name="phone" 
                      value={formData.phone} 
                      onChange={handleChange} 
                      className="w-full border border-gray-300 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-blue-500 outline-none font-semibold min-h-[44px]" 
                      placeholder="08xx-xxxx-xxxx"
                      required 
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                     <div>
                      <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">Jenis Font Struk</label>
                      <select 
                        name="receiptFont" 
                        value={formData.receiptFont || "'Courier New', Courier, monospace"} 
                        onChange={handleChange}
                        className="w-full border border-gray-300 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-blue-500 outline-none font-semibold bg-white min-h-[44px]"
                      >
                        {fontOptions.map(f => (
                          <option key={f.value} value={f.value}>{f.label}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">Ukuran Font Dasar ({fontSize}px)</label>
                      <div className="flex items-center gap-3 pt-2">
                        <input 
                          type="range" 
                          name="receiptFontSize" 
                          min="9" 
                          max="16" 
                          step="1"
                          value={fontSize} 
                          onChange={handleChange}
                          className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">Pesan Kaki (Footer Struk)</label>
                    <textarea 
                      name="footerMessage" 
                      value={formData.footerMessage || ''} 
                      onChange={handleChange} 
                      className="w-full border border-gray-300 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-blue-500 outline-none font-semibold min-h-[44px] resize-none" 
                      rows={3} 
                      placeholder="Pesan di bagian bawah struk..."
                    />
                  </div>

                  <div className="pt-4 border-t border-gray-100 flex items-center justify-between">
                    <button 
                      type="submit" 
                      disabled={isProcessing}
                      className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-6 py-3 rounded-xl transition-all shadow-lg shadow-blue-100 active:scale-95 disabled:opacity-50 min-h-[44px] flex items-center gap-2"
                    >
                      {isProcessing ? 'Memproses...' : 'Simpan Pengaturan'}
                    </button>

                    {isSaved && (
                      <span className="text-xs font-bold text-green-600 bg-green-50 border border-green-200 px-3 py-1.5 rounded-lg flex items-center gap-1">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                          <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                        </svg>
                        Pengaturan Tersimpan!
                      </span>
                    )}
                  </div>

                </div>

                {/* Live Preview Section */}
                <div className="lg:col-span-5 lg:sticky lg:top-4 lg:self-start">
                   <div className="bg-gray-50 rounded-2xl p-4 sm:p-5 border border-gray-200 flex flex-col shadow-xs">
                      <div className="flex items-center justify-between mb-3 shrink-0">
                        <h3 className="text-xs font-bold text-gray-600 uppercase tracking-wider">Live Preview Struk</h3>
                        <span className="text-[10px] font-semibold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full border border-blue-100">58mm / 80mm</span>
                      </div>
                      
                      {/* Scrollable Receipt Container */}
                      <div className="overflow-auto max-h-[60vh] sm:max-h-[65vh] lg:max-h-[calc(100vh-220px)] min-h-[320px] w-full p-2 sm:p-4 rounded-xl bg-gray-200/60 border border-gray-300/70 shadow-inner flex justify-center items-start scroll-smooth" tabIndex={0}>
                          {/* Receipt Paper Element */}
                          <div className="bg-white mx-auto shadow-2xl p-4 text-black relative my-2 shrink-0 border border-gray-200 rounded-sm" 
                               style={{ 
                                  width: '280px',
                                  minWidth: '280px',
                                  fontFamily: formData.receiptFont || "'Courier New', Courier, monospace", 
                                  fontSize: `${fontSize}px`,
                                  lineHeight: '1.4'
                               }}>
                              
                              {/* Header */}
                              <div className="text-center mb-3 pb-2 border-b border-dashed border-gray-800">
                                  {formData.logoUrl && (
                                      <div className="mb-2 flex justify-center">
                                          <img src={formData.logoUrl} alt="Logo" style={{ width: `${formData.logoWidth || 80}px`, height: 'auto' }} />
                                      </div>
                                  )}
                                  <div className="font-bold mb-1" style={{ fontSize: `${titleSize}px` }}>{formData.name || 'Nama Studio'}</div>
                                  <div className="mb-1">{formData.address || 'Alamat Studio'}</div>
                                  <div>{formData.phone || '08xx-xxxx-xxxx'}</div>
                              </div>

                              {/* Meta */}
                              <div className="mb-3">
                                  <div>No: CF-000001</div>
                                  <div>Tgl: {previewDate}</div>
                                  <div>Cust: Pelanggan Contoh</div>
                              </div>

                              {/* Items */}
                              <div className="mb-3">
                                  <div className="flex justify-between font-bold border-b border-gray-300 mb-1 pb-1">
                                      <span>Item</span>
                                      <span>Total</span>
                                  </div>
                                  <div className="mb-1">
                                      <div className="font-bold">Paket Foto Studio</div>
                                      <div className="flex justify-between">
                                          <span>1 x 50.000</span>
                                          <span>50.000</span>
                                      </div>
                                  </div>
                                  <div className="mb-1">
                                      <div className="font-bold">Cetak 4R</div>
                                      <div className="flex justify-between">
                                          <span>2 x 5.000</span>
                                          <span>10.000</span>
                                      </div>
                                  </div>
                              </div>

                              {/* Summary */}
                              <div className="border-t border-dashed border-gray-800 pt-2 mb-3">
                                   <div className="flex justify-between">
                                      <span>Subtotal</span>
                                      <span>60.000</span>
                                  </div>
                                   <div className="flex justify-between font-bold mt-1" style={{ fontSize: `${totalSize}px` }}>
                                      <span>TOTAL</span>
                                      <span>60.000</span>
                                  </div>
                              </div>

                              <div className="border-t border-dotted border-gray-800 pt-2 mb-3">
                                   <div className="flex justify-between">
                                      <span>Bayar (Cash)</span>
                                      <span>100.000</span>
                                  </div>
                                   <div className="flex justify-between">
                                      <span>Kembali</span>
                                      <span>40.000</span>
                                  </div>
                              </div>

                              {/* Footer */}
                              <div className="text-center border-t border-dashed border-gray-800 pt-2 pb-2" style={{ fontSize: `${smallSize}px` }}>
                                  {(formData.footerMessage || 'Terima kasih atas kunjungan Anda. Simpan struk ini sebagai bukti pembayaran.').split('\n').map((line, i) => (
                                      <div key={i}>{line}</div>
                                  ))}
                              </div>

                              {/* Cut Line Visual */}
                              <div className="absolute -bottom-1 left-0 right-0 h-4 bg-[radial-gradient(circle,transparent_50%,#fff_50%)] bg-[length:10px_10px] rotate-180"></div>
                          </div>
                      </div>

                      <p className="text-center text-[11px] text-gray-500 mt-2.5 flex items-center justify-center gap-1 shrink-0">
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16V4m0 0L3 8m4-4l4 4m6 0v12m0 0l4-4m-4 4l-4-4" />
                          </svg>
                          Geser / scroll untuk melihat seluruh isi pratinjau struk
                      </p>
                   </div>
                </div>

              </div>
           </form>
         </div>
       )}

       {/* TAB 2: Penomoran Nota per Kategori */}
       {activeTab === 'numbering' && (
         <div className="flex-1 min-h-0 overflow-y-auto sm:overflow-y-visible scrollbar-thin scroll-smooth space-y-6 animate-fadeIn pb-20 sm:pb-8">
            {/* System Info Banners */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
               <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-2xs flex items-start gap-3">
                  <div className="p-2.5 bg-blue-50 text-blue-600 rounded-xl shrink-0">
                     <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                     </svg>
                  </div>
                  <div>
                     <h4 className="text-xs font-bold text-gray-800 uppercase tracking-wider">Transaksi Atomik</h4>
                     <p className="text-xs text-gray-500 mt-0.5">Penomoran menggunakan Firestore Atomic Transaction untuk mencegah nomor ganda saat dicetak bersamaan.</p>
                  </div>
               </div>

               <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-2xs flex items-start gap-3">
                  <div className="p-2.5 bg-green-50 text-green-600 rounded-xl shrink-0">
                     <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                     </svg>
                  </div>
                  <div>
                     <h4 className="text-xs font-bold text-gray-800 uppercase tracking-wider">Bertambah Saat Cetak</h4>
                     <p className="text-xs text-gray-500 mt-0.5">Nomor urut bertambah (+1) secara otomatis HANYA setelah proses cetak nota berhasil diproses.</p>
                  </div>
               </div>

               <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-2xs flex items-start gap-3">
                  <div className="p-2.5 bg-purple-50 text-purple-600 rounded-xl shrink-0">
                     <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                     </svg>
                  </div>
                  <div>
                     <h4 className="text-xs font-bold text-gray-800 uppercase tracking-wider">Permanen & Unik</h4>
                     <p className="text-xs text-gray-500 mt-0.5">Nomor yang sudah terbit tersimpan permanen di database, tidak dapat diubah atau dipakai ulang.</p>
                  </div>
               </div>
            </div>

            {/* Main Table Card */}
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
               <div className="p-4 sm:p-6 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                     <h2 className="text-base sm:text-lg font-bold text-gray-800">Kode Nota Per Kategori Layanan & Produk</h2>
                     <p className="text-xs text-gray-500 mt-0.5">Atur prefix kode tetap untuk setiap kategori. Counter bersifat independen per kategori.</p>
                  </div>
                  <button
                    type="button"
                    onClick={handleOpenAddCodeModal}
                    className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-xl text-xs font-bold transition-all shadow-md shadow-blue-100 flex items-center gap-1.5 self-start sm:self-auto min-h-[44px]"
                  >
                     <span className="text-base font-bold">+</span> Tambah Kode Kategori
                  </button>
               </div>

               <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                     <thead className="bg-gray-50/80 border-b border-gray-200 text-gray-500 font-bold uppercase tracking-wider">
                        <tr>
                           <th className="px-5 py-3.5">Kategori Layanan / Produk</th>
                           <th className="px-5 py-3.5">Kode Nota Tetap</th>
                           <th className="px-5 py-3.5">Counter Terakhir</th>
                           <th className="px-5 py-3.5">Contoh Nota Berikutnya</th>
                           <th className="px-5 py-3.5 text-right">Aksi</th>
                        </tr>
                     </thead>
                     <tbody className="divide-y divide-gray-100 font-medium">
                        {categoryCodes.length === 0 ? (
                           <tr>
                              <td colSpan={5} className="px-5 py-8 text-center text-gray-400">
                                 Belum ada aturan kode kategori. Klik "+ Tambah Kode Kategori" di atas.
                              </td>
                           </tr>
                        ) : (
                           categoryCodes.map((item) => {
                              const nextNum = (item.lastNumber || 0) + 1;
                              const exampleNota = `${item.code.toUpperCase()}-${String(nextNum).padStart(6, '0')}`;
                              return (
                                 <tr key={item.code} className="hover:bg-gray-50/50 transition-colors">
                                    <td className="px-5 py-4 font-bold text-gray-900">{item.categoryName}</td>
                                    <td className="px-5 py-4">
                                       <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-mono font-bold bg-blue-50 text-blue-700 border border-blue-200">
                                          {item.code.toUpperCase()}
                                       </span>
                                    </td>
                                    <td className="px-5 py-4 text-gray-600 font-mono font-bold">{item.lastNumber || 0}</td>
                                    <td className="px-5 py-4 font-mono font-bold text-green-700">
                                       {exampleNota}
                                    </td>
                                    <td className="px-5 py-4 text-right">
                                       <div className="flex justify-end gap-2">
                                          <button
                                             type="button"
                                             onClick={() => handleOpenEditCodeModal(item)}
                                             className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg text-xs font-bold transition-colors min-h-[36px]"
                                          >
                                             Edit / Reset
                                          </button>
                                          <button
                                             type="button"
                                             onClick={() => handleDeleteCode(item.code)}
                                             className="px-3 py-1.5 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg text-xs font-bold transition-colors min-h-[36px]"
                                          >
                                             Hapus
                                          </button>
                                       </div>
                                    </td>
                                 </tr>
                              );
                           })
                        )}
                     </tbody>
                  </table>
               </div>
            </div>
         </div>
       )}

       {/* Modal Add/Edit Category Code */}
       {isCodeModalOpen && (
          <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
             <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden animate-fadeIn">
                <div className="p-5 border-b border-gray-100 flex justify-between items-center">
                   <h3 className="font-bold text-base text-gray-900">
                      {editingCode ? `Edit Kode Nota: ${editingCode.code}` : 'Tambah Kode Nota Kategori'}
                   </h3>
                   <button
                      type="button"
                      onClick={() => setIsCodeModalOpen(false)}
                      className="text-gray-400 hover:text-gray-600 p-1 rounded-lg"
                   >
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                         <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                   </button>
                </div>

                <form onSubmit={handleSaveCodeSubmit} className="p-5 space-y-4">
                   <div>
                      <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">Nama Kategori</label>
                      <input
                         type="text"
                         value={catNameInput}
                         onChange={(e) => setCatNameInput(e.target.value)}
                         placeholder="Contoh: Cetak Foto, Foto Studio, Laminating, Frame"
                         className="w-full border border-gray-300 rounded-xl px-3.5 py-2.5 text-sm font-semibold focus:ring-2 focus:ring-blue-500 outline-none"
                         required
                      />
                   </div>

                   <div>
                      <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">Kode Prefix Nota (Kode Tetap)</label>
                      <input
                         type="text"
                         value={catCodeInput}
                         onChange={(e) => setCatCodeInput(e.target.value.toUpperCase())}
                         placeholder="Contoh: CF, FS, LM, FR"
                         maxLength={6}
                         disabled={!!editingCode}
                         className="w-full border border-gray-300 rounded-xl px-3.5 py-2.5 text-sm font-mono font-bold uppercase focus:ring-2 focus:ring-blue-500 outline-none disabled:bg-gray-100"
                         required
                      />
                      <p className="text-[10px] text-gray-400 mt-1">Gunakan 2-4 huruf kapital (misal: CF = Cetak Foto, FS = Foto Studio).</p>
                   </div>

                   <div>
                      <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">Counter Terakhir saat ini</label>
                      <input
                         type="number"
                         min="0"
                         value={catLastNumInput}
                         onChange={(e) => setCatLastNumInput(parseInt(e.target.value) || 0)}
                         className="w-full border border-gray-300 rounded-xl px-3.5 py-2.5 text-sm font-mono font-bold focus:ring-2 focus:ring-blue-500 outline-none"
                         required
                      />
                      <p className="text-[10px] text-gray-400 mt-1">Nomor nota cetak berikutnya akan dimulai dari: <strong className="text-green-700">{catCodeInput || 'XX'}-{String((catLastNumInput || 0) + 1).padStart(6, '0')}</strong></p>
                   </div>

                   <div className="pt-3 flex gap-2 justify-end">
                      <button
                         type="button"
                         onClick={() => setIsCodeModalOpen(false)}
                         className="px-4 py-2.5 rounded-xl border border-gray-300 text-gray-700 text-xs font-bold hover:bg-gray-50 transition-colors min-h-[44px]"
                      >
                         Batal
                      </button>
                      <button
                         type="submit"
                         className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md shadow-blue-100 transition-colors min-h-[44px]"
                      >
                         Simpan Kode Nota
                      </button>
                   </div>
                </form>
             </div>
          </div>
       )}
    </div>
  );
};

export default SettingsManagement;
