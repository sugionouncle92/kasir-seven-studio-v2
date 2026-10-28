import React from 'react';
import { Product } from '../types';
import { formatRupiah } from '../utils/formatter';

interface ProductCardProps {
  product: Product;
  onAdd: (product: Product) => void;
}

const ProductCard: React.FC<ProductCardProps> = ({ product, onAdd }) => {
  return (
    <button
      type="button"
      onClick={() => onAdd(product)}
      className="flex flex-col justify-between w-full min-h-[96px] p-3.5 sm:p-4 bg-white border border-gray-200 rounded-xl shadow-sm hover:shadow-md hover:border-blue-400 active:scale-[0.98] transition-all duration-150 text-left group min-w-[44px]"
    >
      <div className="flex flex-col gap-1 w-full">
        <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">{product.category || 'Layanan'}</span>
        <div className="font-bold text-gray-800 text-sm sm:text-base group-hover:text-blue-600 line-clamp-2 leading-tight">
          {product.name}
        </div>
      </div>
      <div className="mt-3 flex items-center justify-between w-full">
        <span className="text-sm sm:text-base font-black text-blue-700 bg-blue-50/80 px-2.5 py-1 rounded-lg">
          {formatRupiah(product.price)}
        </span>
        <span className="h-8 w-8 rounded-lg bg-blue-600 text-white flex items-center justify-center font-bold text-lg shadow-sm group-hover:bg-blue-700 transition-colors">
          +
        </span>
      </div>
    </button>
  );
};

export default ProductCard;

