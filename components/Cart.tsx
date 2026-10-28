import React from 'react';
import { CartItem } from '../types';
import { formatRupiah } from '../utils/formatter';

interface CartProps {
  items: CartItem[];
  onChangeQty: (index: number, qty: number) => void;
  onRemove: (index: number) => void;
}

const Cart: React.FC<CartProps> = ({ items, onChangeQty, onRemove }) => {
  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-48 text-gray-400 border-2 border-dashed border-gray-200 rounded-xl p-4">
        <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 mb-2 opacity-50" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
        </svg>
        <span className="text-sm font-medium">Keranjang Kosong</span>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2.5 max-h-[420px] overflow-y-auto pr-1">
      {items.map((item, idx) => (
        <div key={`${item.id}-${idx}`} className="flex items-center justify-between gap-3 p-3 bg-white rounded-xl border border-gray-200 shadow-sm">
          <div className="flex-1 min-w-0">
            <div className="text-sm font-bold text-gray-800 truncate">{item.name}</div>
            <div className="text-xs text-gray-500 font-medium">{formatRupiah(item.price)}</div>
            <div className="text-xs font-bold text-blue-600 mt-0.5">
              Subtotal: {formatRupiah(item.price * item.qty)}
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <div className="flex items-center border border-gray-300 rounded-lg bg-gray-50 overflow-hidden shadow-inner">
              <button 
                type="button"
                onClick={() => item.qty > 1 ? onChangeQty(idx, item.qty - 1) : onRemove(idx)}
                className="w-10 h-10 flex items-center justify-center text-gray-700 hover:bg-gray-200 active:bg-gray-300 font-bold text-lg min-w-[40px] min-h-[40px]"
                aria-label="Kurangi jumlah"
              >
                -
              </button>
              <input 
                type="number" 
                min="1"
                className="w-11 text-center text-sm font-bold bg-white text-gray-900 border-x border-gray-200 outline-none h-10"
                value={item.qty}
                onChange={(e) => {
                  const val = parseInt(e.target.value);
                  if (!isNaN(val) && val > 0) onChangeQty(idx, val);
                }}
              />
              <button 
                type="button"
                onClick={() => onChangeQty(idx, item.qty + 1)}
                className="w-10 h-10 flex items-center justify-center text-gray-700 hover:bg-gray-200 active:bg-gray-300 font-bold text-lg min-w-[40px] min-h-[40px]"
                aria-label="Tambah jumlah"
              >
                +
              </button>
            </div>

            <button 
              type="button"
              onClick={() => onRemove(idx)}
              className="w-11 h-11 flex items-center justify-center text-red-500 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors min-w-[44px] min-h-[44px]"
              title="Hapus"
              aria-label="Hapus item"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
            </button>
          </div>
        </div>
      ))}
    </div>
  );
};

export default Cart;

