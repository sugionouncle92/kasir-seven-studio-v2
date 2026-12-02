import React, { useState } from 'react';
import { Customer, Sale, StoreConfig } from '../types';
import { formatRupiah } from '../utils/formatter';
import { getReceiptContent, getReceiptStyles } from '../utils/printer';
import BluetoothPrintModal from './BluetoothPrintModal';

interface TransactionHistoryProps {
  sales: Sale[];
  customers?: Customer[];
  storeConfig: StoreConfig;
  onPrint: (sale: Sale) => void;
  onDownloadJpg?: (sale: Sale) => void;
  onOpenWA?: (phone: string) => void;
}

const TransactionHistory: React.FC<TransactionHistoryProps> = ({ sales, customers = [], storeConfig, onPrint, onDownloadJpg, onOpenWA }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [viewReceiptSale, setViewReceiptSale] = useState<Sale | null>(null);
  const [isBluetoothModalOpen, setIsBluetoothModalOpen] = useState(false);

  // Filter sales based on search term
  const filteredSales = sales.filter((sale) => {
    const term = searchTerm.toLowerCase();
    const idMatch = sale.id?.toLowerCase().includes(term);
    const receiptMatch = sale.receiptNumber?.toLowerCase().includes(term);
    const customerMatch = sale.customerName?.toLowerCase().includes(term);
    return idMatch || receiptMatch || customerMatch;
  });

  // Helper to format date safely
  const formatDate = (dateInput: any) => {
    if (!dateInput) return '-';
    const date = dateInput.toDate ? dateInput.toDate() : new Date(dateInput);
    return date.toLocaleString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="p-3 sm:p-6 md:p-8 flex flex-col h-full max-h-full overflow-hidden pb-20 lg:pb-8">
      {/* Header Section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-4 sm:mb-5 gap-3 shrink-0">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-gray-800">Riwayat Transaksi</h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-0.5">Lihat dan kelola semua transaksi studio.</p>
        </div>
        
        <div className="relative w-full sm:w-72">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
          <input
            type="text"
            className="block w-full pl-9 pr-3 py-2.5 border border-gray-300 rounded-xl leading-5 bg-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 text-xs sm:text-sm min-h-[44px]"
            placeholder="Cari nama atau ID..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      {/* Table / Card Section */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm flex-1 min-h-0 overflow-hidden flex flex-col">
        {/* Scrollable List Area */}
        <div className="flex-1 overflow-y-auto min-h-0 scrollbar-thin scroll-smooth">
          {/* Desktop Table View */}
          <div className="hidden sm:block overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50 sticky top-0 z-10 shadow-2xs">
                <tr>
                  <th scope="col" className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider bg-gray-50">ID Transaksi</th>
                  <th scope="col" className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider bg-gray-50">Waktu</th>
                  <th scope="col" className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider bg-gray-50">Pelanggan</th>
                  <th scope="col" className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider bg-gray-50">Item</th>
                  <th scope="col" className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider bg-gray-50">Status</th>
                  <th scope="col" className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider bg-gray-50">Total</th>
                  <th scope="col" className="px-6 py-4 text-right text-xs font-semibold text-gray-500 uppercase tracking-wider bg-gray-50">Aksi</th>
                </tr>
              </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredSales.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-20 text-center">
                    <div className="flex flex-col items-center justify-center text-gray-400">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12 mb-3 opacity-20" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                      </svg>
                      <span className="text-sm">Tidak ada transaksi ditemukan.</span>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredSales.map((sale) => (
                  <tr key={sale.id} className="hover:bg-blue-50/30 transition-colors duration-150">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-mono font-bold text-gray-700">
                      {sale.receiptNumber || sale.id?.substring(0, 8)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                      {formatDate(sale.createdAt)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">{sale.customerName || '-'}</div>
                      {sale.customerPhone && <div className="text-xs text-gray-400">{sale.customerPhone}</div>}
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-600 max-w-xs truncate" title={sale.items.map(i => i.name).join(', ')}>
                        {sale.items.length} Item ({sale.items[0]?.name}
                        {sale.items.length > 1 ? `, +${sale.items.length - 1} lainnya` : ''})
                      </div>
                      {sale.note && (
                        <div className="text-[11px] text-amber-700 bg-amber-50 rounded px-1.5 py-0.5 mt-0.5 inline-block max-w-xs truncate border border-amber-200" title={`Catatan: ${sale.note}`}>
                          📝 {sale.note}
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2.5 py-1 inline-flex text-xs font-semibold rounded-full ${
                        sale.status === 'Lunas' 
                          ? 'bg-green-100 text-green-800' 
                          : sale.status === 'DP' 
                            ? 'bg-yellow-100 text-yellow-800' 
                            : 'bg-red-100 text-red-800'
                      }`}>
                        {sale.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-gray-800">
                      {formatRupiah(sale.total)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <div className="flex justify-end items-center gap-2">
                        {onOpenWA && (
                          <button 
                              type="button"
                              onClick={() => {
                                const targetPhone = sale.customerPhone || customers.find(c => c.name.toLowerCase() === sale.customerName?.toLowerCase())?.phone || '';
                                onOpenWA(targetPhone);
                              }}
                              title={sale.customerPhone ? `QuickLink WA (${sale.customerPhone})` : "Ke QuickLink WA"}
                              className="text-emerald-700 hover:text-white bg-emerald-50 hover:bg-emerald-600 px-2.5 py-2 rounded-lg transition-all border border-emerald-200 min-h-[38px] flex items-center gap-1.5 text-xs font-bold"
                          >
                              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24">
                                <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z"/>
                              </svg>
                              <span>WA</span>
                          </button>
                        )}
                        <button 
                            type="button"
                            onClick={() => setViewReceiptSale(sale)}
                            title="Lihat Preview Struk"
                            className="text-gray-600 hover:text-blue-600 bg-gray-50 hover:bg-blue-50 px-2.5 py-2 rounded-lg transition-colors border border-gray-200 min-h-[38px] flex items-center"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                            </svg>
                        </button>
                        <button 
                            type="button"
                            onClick={() => onPrint(sale)}
                            title="Cetak Struk"
                            className="text-blue-600 hover:text-blue-900 bg-blue-50 hover:bg-blue-100 px-3 py-2 rounded-lg transition-colors flex items-center gap-1.5 text-xs font-bold min-h-[38px]"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                            </svg>
                            Cetak
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile Cards View */}
        <div className="sm:hidden divide-y divide-gray-100 pb-16">
          {filteredSales.length === 0 ? (
            <div className="p-8 text-center text-gray-400 text-xs italic">
              Tidak ada transaksi ditemukan.
            </div>
          ) : (
            filteredSales.map((sale) => (
              <div key={sale.id} className="p-4 space-y-2.5 bg-white">
                <div className="flex justify-between items-start gap-2">
                  <div>
                    <span className="text-xs font-mono font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-md border border-blue-200">
                      No: {sale.receiptNumber || sale.id?.substring(0, 8)}
                    </span>
                    <div className="text-sm font-bold text-gray-900 mt-1">{sale.customerName || 'Pelanggan Umum'}</div>
                    <div className="text-xs text-gray-500 mt-0.5">{formatDate(sale.createdAt)}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-black text-gray-900">{formatRupiah(sale.total)}</div>
                    <span className={`inline-block mt-1 px-2 py-0.5 text-[10px] font-semibold rounded-full ${
                      sale.status === 'Lunas' 
                        ? 'bg-green-100 text-green-800' 
                        : sale.status === 'DP' 
                          ? 'bg-yellow-100 text-yellow-800' 
                          : 'bg-red-100 text-red-800'
                    }`}>
                      {sale.status}
                    </span>
                  </div>
                </div>

                <div className="text-xs text-gray-500 bg-gray-50 p-2 rounded-lg space-y-1">
                  <div>
                    <span className="font-medium text-gray-700">{sale.items.length} Item: </span>
                    {sale.items.map(i => i.name).join(', ')}
                  </div>
                  {sale.note && (
                    <div className="text-[11px] text-amber-700 bg-amber-50 rounded px-2 py-0.5 border border-amber-200 font-medium">
                      📝 {sale.note}
                    </div>
                  )}
                </div>

                <div className="flex justify-end items-center gap-2 pt-1">
                  {onOpenWA && (
                    <button 
                        type="button"
                        onClick={() => {
                          const targetPhone = sale.customerPhone || customers.find(c => c.name.toLowerCase() === sale.customerName?.toLowerCase())?.phone || '';
                          onOpenWA(targetPhone);
                        }}
                        className="text-white bg-emerald-600 hover:bg-emerald-700 px-3 py-2 rounded-xl text-xs font-bold transition-colors min-h-[40px] flex items-center gap-1.5 shadow-xs active:scale-95"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24">
                          <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z"/>
                        </svg>
                        WA
                    </button>
                  )}
                  <button 
                      type="button"
                      onClick={() => setViewReceiptSale(sale)}
                      className="text-gray-700 bg-gray-100 hover:bg-gray-200 px-3 py-2 rounded-xl text-xs font-bold transition-colors min-h-[40px] flex items-center gap-1.5"
                  >
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                      </svg>
                      Preview Struk
                  </button>
                  <button 
                      type="button"
                      onClick={() => onPrint(sale)}
                      className="text-white bg-blue-600 hover:bg-blue-700 px-3.5 py-2 rounded-xl text-xs font-bold transition-colors min-h-[40px] flex items-center gap-1.5 shadow-sm active:scale-95"
                  >
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                      </svg>
                      Cetak
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
        </div>
        
        {/* Pagination Footer */}
        {filteredSales.length > 0 && (
            <div className="bg-white px-4 py-3 border-t border-gray-200 sm:px-6 shrink-0">
                <div className="text-xs text-gray-500 text-center">
                    Menampilkan {filteredSales.length} transaksi
                </div>
            </div>
        )}
      </div>

      {/* Receipt Preview Modal */}
      {viewReceiptSale && (
        <div className="fixed inset-0 z-[60] overflow-y-auto bg-black/50 flex items-center justify-center p-0 sm:p-4">
            <div className="bg-white w-full h-full sm:h-auto sm:max-h-[90vh] sm:max-w-sm sm:rounded-2xl shadow-xl flex flex-col overflow-hidden animate-fadeIn">
                 <div className="bg-white px-5 py-4 border-b border-gray-100 flex justify-between items-center shrink-0">
                    <h3 className="text-base font-bold text-gray-900">Preview Struk</h3>
                    <button 
                      type="button" 
                      onClick={() => setViewReceiptSale(null)} 
                      className="p-2 text-gray-400 hover:text-gray-600 rounded-full min-w-[44px] min-h-[44px] flex items-center justify-center"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                 </div>
                 <div className="p-4 bg-gray-100/80 flex-1 overflow-y-auto overflow-x-auto flex justify-center items-start max-h-[65vh] sm:max-h-[70vh] scroll-smooth">
                     <div className="receipt-preview bg-white shadow-sm border border-gray-200 p-4 my-2 shrink-0 rounded-xl text-gray-900" style={{width: '100%', maxWidth: '340px'}}>
                          <style dangerouslySetInnerHTML={{__html: getReceiptStyles(storeConfig).replace(/body/g, '.receipt-preview')}} />
                          <div dangerouslySetInnerHTML={{__html: getReceiptContent(viewReceiptSale, storeConfig)}} />
                     </div>
                 </div>
                 <div className="bg-gray-50 px-5 py-4 border-t border-gray-100 shrink-0 space-y-2">
                     <div className="grid grid-cols-2 gap-2">
                         <button 
                             type="button"
                             onClick={() => {
                                 onPrint(viewReceiptSale);
                             }}
                             className="flex-1 inline-flex justify-center rounded-xl px-3 py-2.5 bg-blue-600 text-xs font-bold text-white hover:bg-blue-700 active:scale-95 shadow-sm transition-all min-h-[42px] items-center gap-1.5 cursor-pointer"
                         >
                             <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                             </svg>
                             Cetak Nota
                         </button>

                         <button 
                             type="button"
                             onClick={() => setIsBluetoothModalOpen(true)}
                             className="flex-1 inline-flex justify-center rounded-xl px-3 py-2.5 bg-indigo-600 text-xs font-bold text-white hover:bg-indigo-700 active:scale-95 shadow-sm transition-all min-h-[42px] items-center gap-1.5 cursor-pointer"
                         >
                             <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m0-16l6 5-6 4 6 4-6 5" />
                             </svg>
                             Cetak Bluetooth
                         </button>
                     </div>

                     <div className="grid grid-cols-2 gap-2">
                         <button 
                             type="button" 
                             onClick={() => {
                                 if (onDownloadJpg) onDownloadJpg(viewReceiptSale);
                             }} 
                             className="flex-1 inline-flex justify-center rounded-xl border border-gray-300 px-3 py-2.5 bg-white text-xs font-bold text-gray-700 hover:bg-gray-100 active:scale-95 shadow-xs transition-all min-h-[42px] items-center gap-1.5 cursor-pointer"
                         >
                             <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                             </svg>
                             Download JPG
                         </button>

                         <button 
                             type="button" 
                             onClick={() => setIsBluetoothModalOpen(true)} 
                             className="flex-1 inline-flex justify-center items-center gap-1 px-2.5 py-2.5 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-xl text-xs font-bold transition-all active:scale-95 min-h-[42px] cursor-pointer select-none"
                         >
                             <span>ℹ️ Panduan Printer</span>
                         </button>
                     </div>

                     {onOpenWA && (
                         <button 
                             type="button"
                             onClick={() => {
                               const targetPhone = viewReceiptSale.customerPhone || customers.find(c => c.name.toLowerCase() === viewReceiptSale.customerName?.toLowerCase())?.phone || '';
                               setViewReceiptSale(null);
                               onOpenWA(targetPhone);
                             }}
                             className="w-full inline-flex justify-center rounded-xl border border-emerald-200 px-4 py-2.5 bg-emerald-600 text-xs font-bold text-white hover:bg-emerald-700 active:scale-95 shadow-xs transition-all min-h-[42px] items-center gap-2 cursor-pointer"
                         >
                             <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24">
                               <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z"/>
                             </svg>
                             Kirim via QuickLink WA
                         </button>
                     )}
                 </div>
             </div>
         </div>
       )}

      {/* Modal Cetak Bluetooth & Panduan */}
      {isBluetoothModalOpen && viewReceiptSale && (
        <BluetoothPrintModal
          sale={viewReceiptSale}
          storeConfig={storeConfig}
          isOpen={isBluetoothModalOpen}
          onClose={() => setIsBluetoothModalOpen(false)}
        />
      )}
    </div>
  );
};

export default TransactionHistory;