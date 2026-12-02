import React, { useState } from 'react';
import { Sale, StoreConfig } from '../types';
import { printViaRawBt, printViaWebBluetooth } from '../utils/printer';

interface BluetoothPrintModalProps {
  sale: Sale;
  storeConfig: StoreConfig;
  isOpen: boolean;
  onClose: () => void;
  elementId?: string;
}

export const BluetoothPrintModal: React.FC<BluetoothPrintModalProps> = ({
  sale,
  storeConfig,
  isOpen,
  onClose,
  elementId = 'receipt-thermal-preview'
}) => {
  const [activeTab, setActiveTab] = useState<'quick' | 'guide_android' | 'guide_windows'>('quick');
  const [isProcessingRawBt, setIsProcessingRawBt] = useState(false);
  const [isConnectingBle, setIsConnectingBle] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ text: string; type: 'info' | 'success' | 'error' } | null>(null);

  if (!isOpen) return null;

  const handlePrintRawBt = async () => {
    setIsProcessingRawBt(true);
    setStatusMessage({ text: 'Menyiapkan struk untuk RawBT...', type: 'info' });
    try {
      await printViaRawBt(sale, storeConfig, elementId);
      setStatusMessage({ 
        text: 'Perintah cetak dikirim ke RawBT! Jika RawBT belum terpasang, silakan unduh dari Google Play Store.', 
        type: 'success' 
      });
    } catch (err) {
      setStatusMessage({ 
        text: 'Gagal membuka RawBT: ' + (err instanceof Error ? err.message : String(err)), 
        type: 'error' 
      });
    } finally {
      setIsProcessingRawBt(false);
    }
  };

  const handlePrintWebBle = async () => {
    setIsConnectingBle(true);
    setStatusMessage({ text: 'Membuka pemindai Bluetooth... Silakan pilih printer Anda di jendela browser.', type: 'info' });
    try {
      const success = await printViaWebBluetooth(sale, storeConfig);
      if (success) {
        setStatusMessage({ text: 'Nota berhasil dicetak ke printer Bluetooth!', type: 'success' });
      } else {
        setStatusMessage({ text: 'Pemilihan printer dibatalkan.', type: 'info' });
      }
    } catch (err) {
      console.error('Web Bluetooth error:', err);
      setStatusMessage({ 
        text: 'Koneksi Bluetooth gagal: ' + (err instanceof Error ? err.message : String(err)), 
        type: 'error' 
      });
    } finally {
      setIsConnectingBle(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[90] overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
      <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-fadeIn border border-gray-100 max-h-[90vh]">
        {/* Modal Header */}
        <div className="bg-gradient-to-r from-blue-700 via-indigo-700 to-indigo-900 px-5 py-4 text-white flex justify-between items-center shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-white/10 rounded-xl">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m0-16l6 5-6 4 6 4-6 5" />
              </svg>
            </div>
            <div>
              <h3 className="text-base font-bold leading-tight">Cetak via Printer Bluetooth</h3>
              <p className="text-xs text-blue-200">Solusi cetak thermal 58mm / 80mm</p>
            </div>
          </div>
          <button 
            type="button" 
            onClick={onClose} 
            className="p-1.5 text-white/80 hover:text-white hover:bg-white/10 rounded-full transition-colors"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-gray-200 bg-gray-50 px-4 pt-2 gap-2 text-xs font-bold shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('quick')}
            className={`pb-2.5 px-3 border-b-2 transition-all ${
              activeTab === 'quick'
                ? 'border-indigo-600 text-indigo-700'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            Pilihan Cetak
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('guide_android')}
            className={`pb-2.5 px-3 border-b-2 transition-all ${
              activeTab === 'guide_android'
                ? 'border-indigo-600 text-indigo-700'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            Panduan HP Android
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('guide_windows')}
            className={`pb-2.5 px-3 border-b-2 transition-all ${
              activeTab === 'guide_windows'
                ? 'border-indigo-600 text-indigo-700'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            Panduan Laptop / Windows
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 overflow-y-auto space-y-4 flex-1">
          {statusMessage && (
            <div className={`p-3 rounded-xl text-xs font-semibold flex items-start gap-2 ${
              statusMessage.type === 'success' 
                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' 
                : statusMessage.type === 'error'
                ? 'bg-red-50 text-red-800 border border-red-200'
                : 'bg-blue-50 text-blue-800 border border-blue-200'
            }`}>
              <span className="shrink-0 mt-0.5">
                {statusMessage.type === 'success' ? '✓' : statusMessage.type === 'error' ? '✕' : 'ℹ'}
              </span>
              <span>{statusMessage.text}</span>
            </div>
          )}

          {activeTab === 'quick' && (
            <div className="space-y-3">
              {/* Opsi 1: RawBT (Direkomendasikan Android) */}
              <div className="p-4 rounded-xl border border-indigo-200 bg-indigo-50/50 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-indigo-600 text-white">
                      Rekomendasi HP
                    </span>
                    <h4 className="text-sm font-bold text-gray-800">Cetak via RawBT (Android)</h4>
                  </div>
                </div>
                <p className="text-xs text-gray-600 leading-relaxed">
                  Buka struk transaksi langsung di aplikasi <strong>RawBT Printer</strong> untuk mencetak instan ke printer Bluetooth tanpa perlu ribet setting.
                </p>
                <div className="pt-1 flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={isProcessingRawBt}
                    onClick={handlePrintRawBt}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 disabled:bg-gray-300 text-white text-xs font-bold rounded-xl shadow-xs transition-all cursor-pointer"
                  >
                    {isProcessingRawBt ? (
                      <>
                        <svg className="animate-spin h-3.5 w-3.5 text-white" viewBox="0 0 24 24" fill="none">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        Menyiapkan Struk...
                      </>
                    ) : (
                      <>
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                        </svg>
                        Cetak ke RawBT Sekarang
                      </>
                    )}
                  </button>

                  <a
                    href="https://play.google.com/store/apps/details?id=ru.a402d.rawbtprinter"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 px-3 py-2.5 bg-white border border-gray-300 hover:bg-gray-100 text-gray-700 text-xs font-semibold rounded-xl transition-colors"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5 text-emerald-600" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M3.609 1.814L13.792 12 3.61 22.186c-.198-.198-.31-.47-.31-.765V2.58c0-.296.112-.567.31-.766zm11.242 11.243L17.5 10.41l-2.649-2.647 2.649 2.647zm-1.059-1.057l2.842-1.644-8.892-5.148 6.05 6.792zm2.842 1.644l-2.842-1.644-6.05 6.792 8.892-5.148z"/>
                    </svg>
                    Download RawBT (Play Store)
                  </a>
                </div>
              </div>

              {/* Opsi 2: Web Bluetooth BLE */}
              <div className="p-4 rounded-xl border border-gray-200 bg-gray-50/60 space-y-2">
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-700">
                    Chrome Web BLE
                  </span>
                  <h4 className="text-sm font-bold text-gray-800">Hubungkan Langsung via Bluetooth</h4>
                </div>
                <p className="text-xs text-gray-600 leading-relaxed">
                  Pindai dan hubungkan langsung dari browser Google Chrome ke printer thermal Bluetooth BLE tanpa aplikasi perantara.
                </p>
                <div className="pt-1">
                  <button
                    type="button"
                    disabled={isConnectingBle}
                    onClick={handlePrintWebBle}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 disabled:bg-gray-300 text-white text-xs font-bold rounded-xl shadow-xs transition-all cursor-pointer"
                  >
                    {isConnectingBle ? (
                      <>
                        <svg className="animate-spin h-3.5 w-3.5 text-white" viewBox="0 0 24 24" fill="none">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        Mencari Printer Bluetooth...
                      </>
                    ) : (
                      <>
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m0-16l6 5-6 4 6 4-6 5" />
                        </svg>
                        Pindai & Cetak Langsung
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'guide_android' && (
            <div className="space-y-3 text-xs text-gray-700 leading-relaxed">
              <div className="bg-amber-50 border border-amber-200 text-amber-900 p-3 rounded-xl">
                <strong>Mengapa printer Bluetooth tidak muncul di HP Android?</strong>
                <p className="mt-1">
                  Secara bawaan, Android tidak menyertakan driver Bluetooth thermal di menu cetak sistem. Anda cukup memasang aplikasi <strong>RawBT Print Service</strong> sekali saja agar printer otomatis muncul di tombol <em>Cetak Nota</em>.
                </p>
              </div>

              <div className="space-y-2">
                <div className="flex gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-indigo-600 text-white font-bold flex items-center justify-center shrink-0 text-[11px]">1</span>
                  <div>
                    <strong>Instal Aplikasi RawBT Print Service:</strong>
                    <p className="text-gray-500">Buka Google Play Store di HP Anda, cari dan instal <strong>RawBT Print Service</strong>.</p>
                  </div>
                </div>

                <div className="flex gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-indigo-600 text-white font-bold flex items-center justify-center shrink-0 text-[11px]">2</span>
                  <div>
                    <strong>Sambungkan Printer di Aplikasi RawBT:</strong>
                    <p className="text-gray-500">Buka RawBT, pilih koneksi <strong>Bluetooth</strong>, dan pilih printer thermal yang sudah di-pair (misal POS-58, Panda, Eppos, RPP02N).</p>
                  </div>
                </div>

                <div className="flex gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-indigo-600 text-white font-bold flex items-center justify-center shrink-0 text-[11px]">3</span>
                  <div>
                    <strong>Aktifkan Layanan Cetak di Pengaturan HP:</strong>
                    <p className="text-gray-500">Buka <strong>Pengaturan HP (Settings) &gt; Perangkat Terhubung / Koneksi &gt; Pencetakan (Printing)</strong> &gt; Ketuk <strong>RawBT Print Service</strong> lalu ubah menjadi <strong>Aktif (ON)</strong>.</p>
                  </div>
                </div>

                <div className="flex gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-indigo-600 text-white font-bold flex items-center justify-center shrink-0 text-[11px]">4</span>
                  <div>
                    <strong>Selesai!</strong>
                    <p className="text-gray-500">Sekarang saat Anda menekan tombol <strong>Cetak Nota</strong> di aplikasi, printer Bluetooth thermal Anda akan langsung muncul di daftar pilihan printer.</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'guide_windows' && (
            <div className="space-y-3 text-xs text-gray-700 leading-relaxed">
              <div className="bg-blue-50 border border-blue-200 text-blue-900 p-3 rounded-xl">
                <strong>Setting Printer Bluetooth di Komputer / Laptop Windows:</strong>
                <p className="mt-1">
                  Printer Bluetooth di Windows perlu diarahkan ke Virtual COM Port atau dipasangi driver printer thermal (POS-58 / Generic Text) agar terbaca saat cetak web.
                </p>
              </div>

              <div className="space-y-2">
                <div className="flex gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-blue-600 text-white font-bold flex items-center justify-center shrink-0 text-[11px]">1</span>
                  <div>
                    <strong>Pairing Printer di Windows:</strong>
                    <p className="text-gray-500">Buka <strong>Settings &gt; Bluetooth &amp; devices &gt; Add device</strong>, nyalakan printer dan hubungkan (PIN default biasanya 0000 atau 1234).</p>
                  </div>
                </div>

                <div className="flex gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-blue-600 text-white font-bold flex items-center justify-center shrink-0 text-[11px]">2</span>
                  <div>
                    <strong>Cek Port Printer Bluetooth:</strong>
                    <p className="text-gray-500">Buka <strong>Control Panel &gt; Devices and Printers &gt; Properties printer Bluetooth &gt; tab Services</strong>, lihat nomor COM Port yang tertera (misal: COM3 atau COM4).</p>
                  </div>
                </div>

                <div className="flex gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-blue-600 text-white font-bold flex items-center justify-center shrink-0 text-[11px]">3</span>
                  <div>
                    <strong>Pasang Driver Thermal:</strong>
                    <p className="text-gray-500">Instal driver POS-58 atau <strong>Generic / Text Only</strong> di Windows dan arahkan port-nya ke COM Port printer Bluetooth tersebut.</p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="bg-gray-50 px-5 py-3 border-t border-gray-100 flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-gray-200 hover:bg-gray-300 active:bg-gray-400 text-gray-800 rounded-xl text-xs font-bold transition-all"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};

export default BluetoothPrintModal;
