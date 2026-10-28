import React from 'react';
import { Sale } from '../types';
import { formatRupiah } from '../utils/formatter';

interface RecentSalesProps {
  sales: Sale[];
  onPrint: (sale: Sale) => void;
}

const RecentSales: React.FC<RecentSalesProps> = ({ sales, onPrint }) => {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 flex flex-col h-full overflow-hidden">
      <div className="p-4 border-b border-gray-100 bg-gray-50">
        <h2 className="font-semibold text-gray-700 flex items-center gap-2">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          Riwayat Transaksi
        </h2>
      </div>
      
      <div className="flex-1 overflow-y-auto p-0">
        {sales.length === 0 ? (
          <div className="p-4 text-center text-sm text-gray-500">Belum ada data</div>
        ) : (
          sales.map((sale) => (
            <div key={sale.id} className="p-3 border-b border-gray-50 hover:bg-blue-50 transition-colors">
              <div className="flex justify-between items-start">
                <div>
                  <div className="text-sm font-medium text-gray-800">{sale.customerName || 'Customer Umum'}</div>
                  <div className="text-xs text-blue-700 font-mono font-bold mt-1 bg-blue-50 px-1.5 py-0.5 rounded border border-blue-200 inline-block">
                    {sale.receiptNumber || sale.id?.slice(0, 8)}
                  </div>
                  <div className="text-xs text-gray-500 mt-0.5">
                    {sale.createdAt?.toDate ? sale.createdAt.toDate().toLocaleTimeString('id-ID', {hour: '2-digit', minute:'2-digit'}) : 'Baru saja'}
                  </div>
                </div>
                <div className="flex flex-col items-end gap-2">
                  <div className="text-sm font-bold text-blue-600">{formatRupiah(sale.subtotal)}</div>
                  <button 
                    onClick={() => onPrint(sale)}
                    className="flex items-center gap-1 text-xs bg-white border border-gray-300 text-gray-600 px-2 py-1 rounded hover:bg-gray-100 hover:text-gray-900 transition-colors shadow-sm"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                    </svg>
                    Struk
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default RecentSales;
