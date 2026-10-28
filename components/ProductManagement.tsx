
import React, { useState, useMemo } from 'react';
import { Product, CategoryReceiptCode, QuickTransactionTemplate } from '../types';
import { formatRupiah } from '../utils/formatter';
import { CategoryManagementModal } from './CategoryManagementModal';
import { getFallbackCategoryCode } from '../services/firebaseService';

interface ProductManagementProps {
  products: Product[];
  onAddProduct: (product: Product) => void;
  onUpdateProduct: (product: Product) => void;
  onDeleteProduct: (id: string) => void;
  categoryCodes?: CategoryReceiptCode[];
  onSaveCategoryCode?: (code: CategoryReceiptCode) => Promise<void>;
  onDeleteCategoryCode?: (code: string) => Promise<void>;
  quickTemplates?: QuickTransactionTemplate[];
}

const ProductManagement: React.FC<ProductManagementProps> = ({ 
  products, 
  onAddProduct, 
  onUpdateProduct, 
  onDeleteProduct,
  categoryCodes = [],
  onSaveCategoryCode,
  onDeleteCategoryCode,
  quickTemplates = []
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Semua');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isCategoryManageOpen, setIsCategoryManageOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  
  // New/Edit Product Form State
  const [newName, setNewName] = useState('');
  const [newPrice, setNewPrice] = useState('');
  const [newCategory, setNewCategory] = useState('Jasa');
  const [newType, setNewType] = useState('Jasa');
  const [newDescription, setNewDescription] = useState('');
  const [newIsActive, setNewIsActive] = useState(true);

  // Saved custom categories with localStorage persistence
  const [savedCustomCategories, setSavedCustomCategories] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('studio_custom_saved_categories');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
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
  const availableCategories = useMemo(() => {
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

  // For the filter dropdown: includes 'Semua' as the first option
  const filterCategories = useMemo(() => {
    return ['Semua', ...availableCategories];
  }, [availableCategories]);

  // Count products for each category
  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    products.forEach(p => {
      const cat = (p.category?.trim() || 'Lainnya').toLowerCase();
      counts[cat] = (counts[cat] || 0) + 1;
    });
    return counts;
  }, [products]);

  // Handlers for Category Management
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
    try {
      const rawTimes = localStorage.getItem('studio_category_created_at');
      const times: Record<string, number> = rawTimes ? JSON.parse(rawTimes) : {};
      times[trimmed.toLowerCase()] = Date.now();
      localStorage.setItem('studio_category_created_at', JSON.stringify(times));
    } catch (e) {}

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

    setSelectedCategory(trimmed);
  };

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
    try {
      const rawTimes = localStorage.getItem('studio_category_created_at');
      const times: Record<string, number> = rawTimes ? JSON.parse(rawTimes) : {};
      if (times[oldNorm]) {
        times[newTrimmed.toLowerCase()] = times[oldNorm];
        delete times[oldNorm];
      } else {
        times[newTrimmed.toLowerCase()] = Date.now();
      }
      localStorage.setItem('studio_category_created_at', JSON.stringify(times));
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

    // 4. If current filter selected category is oldName, update it
    if (selectedCategory.trim().toLowerCase() === oldNorm) {
      setSelectedCategory(newTrimmed);
    }

    alert(`Nama kategori berhasil diubah menjadi "${newTrimmed}".`);
  };

  // Delete Category (supports skipConfirm for bulk deletion)
  const handleDeleteCategory = async (catName: string, skipConfirm: boolean = false): Promise<boolean> => {
    const norm = catName.trim().toLowerCase();

    // 1. Check if category still has products
    const relatedProducts = products.filter(p => (p.category?.trim() || '').toLowerCase() === norm);
    if (relatedProducts.length > 0) {
      if (!skipConfirm) {
        alert(`Kategori "${catName}" tidak dapat dihapus karena masih digunakan oleh ${relatedProducts.length} produk/layanan (${relatedProducts.map(p => p.name).slice(0, 3).join(', ')}${relatedProducts.length > 3 ? '...' : ''}). Hapus atau pindahkan produk/layanan ke kategori lain terlebih dahulu.`);
      }
      return false;
    }

    // 2. Check if used in templates
    const templatesList = quickTemplates || [];
    const usedInTemplates = templatesList.filter(t => 
      t.items.some(i => (i.category?.trim() || '').toLowerCase() === norm)
    );
    if (usedInTemplates.length > 0) {
      if (skipConfirm) {
        return false;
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
    try {
      const rawTimes = localStorage.getItem('studio_category_created_at');
      const times: Record<string, number> = rawTimes ? JSON.parse(rawTimes) : {};
      delete times[norm];
      localStorage.setItem('studio_category_created_at', JSON.stringify(times));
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
      setSelectedCategory('Semua');
    }

    if (!skipConfirm) {
      alert(`Kategori "${catName}" berhasil dihapus.`);
    }
    return true;
  };

  const handleAddSubcategory = async (categoryName: string, subcatName: string, price: number) => {
    const newProduct: Product = {
      id: `prod-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      name: subcatName.trim(),
      category: categoryName.trim(),
      price: Math.max(0, price || 0),
      type: 'Jasa',
      description: `Layanan ${categoryName.trim()} - ${subcatName.trim()}`,
      isActive: true
    };
    try {
      onAddProduct(newProduct);
      alert(`Produk/Layanan "${subcatName}" berhasil ditambahkan ke kategori "${categoryName}".`);
    } catch (e) {
      console.error("Gagal menambahkan produk/layanan:", e);
      alert("Gagal menambahkan produk/layanan.");
    }
  };

  const handleEditSubcategory = async (product: Product, newName: string, newPrice: number) => {
    try {
      onUpdateProduct({
        ...product,
        name: newName.trim(),
        price: Math.max(0, newPrice || 0)
      });
      alert(`Produk/Layanan "${newName}" berhasil diperbarui.`);
    } catch (e) {
      console.error("Gagal memperbarui produk/layanan:", e);
      alert("Gagal memperbarui produk/layanan.");
    }
  };

  const handleDeleteSubcategory = async (product: Product) => {
    if (window.confirm(`Apakah Anda yakin ingin menghapus produk/layanan "${product.name}"?`)) {
      onDeleteProduct(product.id);
    }
  };

  // Filter products based on search term AND selected category
  const filteredProducts = products.filter(p => {
    const matchesSearch = p.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                         (p.description || '').toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === 'Semua' || 
                           (p.category && p.category.toLowerCase() === selectedCategory.toLowerCase());
    return matchesSearch && matchesCategory;
  });

  const handleAddNewClick = () => {
    setEditingId(null);
    setNewName('');
    setNewPrice('');
    setNewCategory('Jasa');
    setNewType('Jasa');
    setNewDescription('');
    setNewIsActive(true);
    setIsModalOpen(true);
  };

  const handleEditClick = (product: Product) => {
    setEditingId(product.id);
    setNewName(product.name);
    setNewPrice(product.price.toString());
    setNewCategory(product.category || 'Jasa');
    setNewType(product.type || 'Jasa');
    setNewDescription(product.description || '');
    setNewIsActive(product.isActive !== false);
    setIsModalOpen(true);
  };

  const handleToggleActive = (product: Product) => {
    const currentActive = product.isActive !== false;
    onUpdateProduct({
      ...product,
      isActive: !currentActive
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName || !newPrice) return;

    const price = parseInt(newPrice.replace(/\D/g, '')) || 0;
    
    if (editingId) {
      const updatedProduct: Product = {
        id: editingId,
        name: newName,
        price: price,
        category: newCategory,
        type: newType,
        description: newDescription,
        isActive: newIsActive
      };
      onUpdateProduct(updatedProduct);
    } else {
      const newProduct: Product = {
        id: `prod-${Date.now()}`,
        name: newName,
        price: price,
        category: newCategory,
        type: newType,
        description: newDescription,
        isActive: newIsActive
      };
      onAddProduct(newProduct);
    }
    
    setEditingId(null);
    setIsModalOpen(false);
  };

  return (
    <div className="p-3 sm:p-6 md:p-8 h-full max-h-full flex flex-col bg-gray-50/30 overflow-hidden sm:overflow-y-auto pb-20 sm:pb-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-4 sm:mb-6 gap-3 shrink-0">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-gray-800">Produk & Layanan</h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-0.5">Kelola daftar harga dan jenis layanan studio Anda.</p>
        </div>
        
        <div className="flex flex-col sm:flex-row gap-2.5 w-full sm:w-auto">
          <div className="relative w-full sm:w-64 md:w-80">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
            <input
              type="text"
              className="block w-full pl-9 pr-3 py-2.5 border border-gray-200 rounded-xl leading-5 bg-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-xs sm:text-sm shadow-sm transition-all min-h-[44px]"
              placeholder="Cari nama atau deskripsi..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <button 
            type="button"
            onClick={handleAddNewClick}
            className="bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 whitespace-nowrap shadow-md shadow-blue-100 transition-all min-h-[44px]"
          >
            <span className="text-lg sm:text-xl">+</span> Tambah Baru
          </button>
        </div>
      </div>

      {/* Minimalist Stats Area */}
      <div className="mb-3 bg-white px-3 py-2 rounded-xl border border-gray-200 shadow-2xs inline-flex items-center gap-2.5 w-full sm:w-auto self-start shrink-0">
        <div className="bg-purple-50 p-1.5 rounded-lg text-purple-600 shrink-0">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
          </svg>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Total Layanan:</span>
          <span className="text-sm sm:text-base font-extrabold text-gray-800">{products.length}</span>
        </div>
      </div>

      {/* Category Filter Dropdown & Kelola Kategori Button */}
      <div className="mb-4 sm:mb-5 flex flex-wrap items-center gap-2.5 sm:gap-3 bg-white p-3 rounded-2xl border border-gray-200 shadow-sm w-full sm:w-auto self-start shrink-0">
        <label htmlFor="product-category-filter" className="text-xs font-bold text-gray-600 uppercase tracking-wider shrink-0 flex items-center gap-1.5 pl-1">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293L3.293 7.293A1 1 0 013 6.586V4z" />
          </svg>
          Filter Kategori:
        </label>
        <select
          id="product-category-filter"
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          className="bg-gray-50 border border-gray-200 text-gray-800 text-xs sm:text-sm font-bold rounded-xl px-3 py-2 pr-8 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 block w-full sm:w-64 transition-all cursor-pointer min-h-[40px]"
        >
          {filterCategories.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={() => setIsCategoryManageOpen(true)}
          className="flex items-center justify-center gap-1.5 text-xs font-bold text-gray-700 bg-white border border-gray-200 hover:border-gray-300 hover:bg-gray-50 px-3 py-2 rounded-xl shadow-2xs transition-all shrink-0 min-h-[40px] w-full sm:w-auto"
          title="Kelola Kategori"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
          <span>⚙ Kelola Kategori</span>
        </button>
      </div>

      {/* Table / Card Section */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm flex-1 min-h-0 sm:min-h-fit overflow-hidden flex flex-col">
        {/* Desktop Table */}
        <div className="hidden sm:block overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-100">
            <thead className="bg-gray-50/80">
              <tr>
                <th className="px-6 py-4 text-left text-[10px] font-bold text-gray-400 uppercase tracking-widest">Nama Produk / Layanan</th>
                <th className="px-6 py-4 text-left text-[10px] font-bold text-gray-400 uppercase tracking-widest">Kategori</th>
                <th className="px-6 py-4 text-left text-[10px] font-bold text-gray-400 uppercase tracking-widest">Tipe</th>
                <th className="px-6 py-4 text-left text-[10px] font-bold text-gray-400 uppercase tracking-widest">Harga</th>
                <th className="px-6 py-4 text-left text-[10px] font-bold text-gray-400 uppercase tracking-widest">Status</th>
                <th className="px-6 py-4 text-left text-[10px] font-bold text-gray-400 uppercase tracking-widest">Deskripsi</th>
                <th className="px-6 py-4 text-right text-[10px] font-bold text-gray-400 uppercase tracking-widest">Aksi</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-100">
              {filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-16 text-center">
                    <div className="flex flex-col items-center justify-center text-gray-300">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12 mb-3 opacity-20" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
                      </svg>
                      <span className="text-sm font-medium">Tidak ada produk pada kategori ini.</span>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredProducts.map((product) => {
                  const isActive = product.isActive !== false;
                  return (
                    <tr key={product.id} className="hover:bg-blue-50/20 transition-colors">
                      <td className="px-6 py-4">
                        <div className="text-sm font-bold text-gray-800">{product.name}</div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="bg-gray-100 text-gray-600 font-bold px-2.5 py-1 rounded text-[10px] uppercase">
                          {product.category || '-'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-500 font-medium">{product.type || '-'}</td>
                      <td className="px-6 py-4 text-sm font-black text-gray-900">{formatRupiah(product.price)}</td>
                      <td className="px-6 py-4">
                        <span className={`font-bold px-2.5 py-1 rounded text-[10px] uppercase tracking-wider inline-block ${
                          isActive 
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' 
                            : 'bg-red-50 text-red-600 border border-red-200'
                        }`}>
                          {isActive ? 'Aktif' : 'Nonaktif'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-400 max-w-xs truncate italic">
                        {product.description || '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right">
                        <div className="flex justify-end gap-1.5">
                            <button 
                              type="button"
                              onClick={() => handleToggleActive(product)}
                              className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border transition-all min-h-[36px] ${
                                isActive 
                                  ? 'text-amber-700 bg-amber-50 hover:bg-amber-100 border-amber-200' 
                                  : 'text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border-emerald-200'
                              }`}
                              title={isActive ? "Nonaktifkan item dari transaksi baru" : "Aktifkan item untuk transaksi"}
                            >
                              {isActive ? 'Nonaktifkan' : 'Aktifkan'}
                            </button>
                            <button 
                              type="button"
                              onClick={() => handleEditClick(product)}
                              className="text-blue-600 hover:bg-blue-50 px-2.5 py-1.5 rounded-lg text-xs font-bold border border-blue-200 transition-all min-h-[36px]"
                            >
                              Edit
                            </button>
                            <button 
                              type="button"
                              onClick={() => onDeleteProduct(product.id)}
                              className="text-red-500 hover:bg-red-50 px-2.5 py-1.5 rounded-lg text-xs font-bold border border-red-200 transition-all min-h-[36px]"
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

        {/* Mobile Cards View */}
        <div className="sm:hidden flex-1 overflow-y-auto min-h-0 scrollbar-thin scroll-smooth divide-y divide-gray-100 pb-20">
          {filteredProducts.length === 0 ? (
            <div className="p-8 text-center text-gray-400 text-xs italic">
              Tidak ada produk pada kategori ini.
            </div>
          ) : (
            filteredProducts.map((product) => {
              const isActive = product.isActive !== false;
              return (
                <div key={product.id} className="p-4 space-y-2 bg-white">
                  <div className="flex justify-between items-start gap-2">
                    <div>
                      <div className="flex items-center gap-1.5">
                        <h3 className="font-bold text-gray-800 text-sm">{product.name}</h3>
                        <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded uppercase ${
                          isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-600'
                        }`}>
                          {isActive ? 'Aktif' : 'Nonaktif'}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="bg-blue-50 text-blue-700 font-bold px-2 py-0.5 rounded text-[10px] uppercase">
                          {product.category || '-'}
                        </span>
                        <span className="text-[10px] text-gray-400">{product.type || '-'}</span>
                      </div>
                    </div>
                    <div className="text-sm font-black text-blue-600">{formatRupiah(product.price)}</div>
                  </div>

                  {product.description && (
                    <p className="text-xs text-gray-500 italic">{product.description}</p>
                  )}

                  <div className="flex justify-end gap-1.5 pt-2">
                    <button 
                      type="button"
                      onClick={() => handleToggleActive(product)}
                      className={`border px-2.5 py-1.5 rounded-lg text-xs font-bold transition-colors min-h-[38px] flex items-center ${
                        isActive
                          ? 'text-amber-700 border-amber-200 bg-amber-50'
                          : 'text-emerald-700 border-emerald-200 bg-emerald-50'
                      }`}
                    >
                      {isActive ? 'Nonaktifkan' : 'Aktifkan'}
                    </button>
                    <button 
                      type="button"
                      onClick={() => handleEditClick(product)}
                      className="text-blue-600 border border-blue-200 px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-blue-50 transition-colors min-h-[38px] flex items-center"
                    >
                      Edit
                    </button>
                    <button 
                      type="button"
                      onClick={() => onDeleteProduct(product.id)}
                      className="text-red-500 border border-red-200 px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-red-50 transition-colors min-h-[38px] flex items-center"
                    >
                      Hapus
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Add/Edit Product Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[100] overflow-y-auto bg-gray-900/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full h-full sm:h-auto sm:max-h-[90vh] sm:max-w-xl sm:rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-fadeIn">
              <form onSubmit={handleSubmit} className="flex flex-col h-full sm:h-auto">
                <div className="bg-white px-5 sm:px-8 pt-5 sm:pt-8 pb-4 border-b border-gray-100 flex justify-between items-center shrink-0">
                  <div className="flex items-center gap-3">
                    <div className="bg-blue-100 p-2.5 rounded-xl text-blue-600">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 sm:h-6 sm:w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v3m0 0v3m0-3h3m-3 0H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </div>
                    <div>
                      <h3 className="text-base sm:text-xl font-black text-gray-900">
                        {editingId ? 'Edit Produk' : 'Produk Baru'}
                      </h3>
                      <p className="text-xs sm:text-sm text-gray-500">Isi informasi detail layanan Anda.</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="p-2 text-gray-400 hover:text-gray-600 rounded-full min-w-[44px] min-h-[44px] flex items-center justify-center"
                  >
                    &times;
                  </button>
                </div>

                <div className="p-5 sm:p-8 overflow-y-auto flex-1 space-y-4">
                    <div>
                      <label className="block text-[10px] sm:text-xs font-bold text-gray-400 uppercase mb-1 tracking-widest">Nama Produk / Layanan</label>
                      <input 
                        required 
                        type="text" 
                        value={newName} 
                        onChange={e=>setNewName(e.target.value)} 
                        placeholder="Contoh: Paket Pre-Wedding"
                        className="mt-1 block w-full border border-gray-200 bg-gray-50 rounded-xl py-3 px-4 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all text-sm font-medium min-h-[44px]" 
                      />
                    </div>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                            <label className="block text-[10px] sm:text-xs font-bold text-gray-400 uppercase mb-1 tracking-widest">Kategori</label>
                            <div className="relative">
                              <select 
                                value={newCategory} 
                                onChange={e=>setNewCategory(e.target.value)} 
                                className="mt-1 block w-full border border-gray-200 bg-gray-50 rounded-xl py-3 px-4 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all text-sm appearance-none font-medium min-h-[44px]"
                              >
                                {availableCategories.map(cat => (
                                  <option key={cat} value={cat}>{cat}</option>
                                ))}
                                <option value="Kustom">--- Tambah Baru ---</option>
                              </select>
                              <div className="absolute right-4 top-4 pointer-events-none text-gray-400">
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                </svg>
                              </div>
                            </div>
                        </div>
                        <div>
                            <label className="block text-[10px] sm:text-xs font-bold text-gray-400 uppercase mb-1 tracking-widest">Tipe</label>
                            <div className="relative">
                              <select 
                                value={newType} 
                                onChange={e=>setNewType(e.target.value)} 
                                className="mt-1 block w-full border border-gray-200 bg-gray-50 rounded-xl py-3 px-4 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all text-sm appearance-none font-medium min-h-[44px]"
                              >
                                  <option>Jasa</option>
                                  <option>Barang</option>
                              </select>
                              <div className="absolute right-4 top-4 pointer-events-none text-gray-400">
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                </svg>
                              </div>
                            </div>
                        </div>
                        <div>
                            <label className="block text-[10px] sm:text-xs font-bold text-gray-400 uppercase mb-1 tracking-widest">Status</label>
                            <div className="relative">
                              <select 
                                value={newIsActive ? 'active' : 'inactive'} 
                                onChange={e=>setNewIsActive(e.target.value === 'active')} 
                                className="mt-1 block w-full border border-gray-200 bg-gray-50 rounded-xl py-3 px-4 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all text-sm appearance-none font-medium min-h-[44px]"
                              >
                                  <option value="active">Aktif</option>
                                  <option value="inactive">Nonaktif</option>
                              </select>
                              <div className="absolute right-4 top-4 pointer-events-none text-gray-400">
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                </svg>
                              </div>
                            </div>
                        </div>
                    </div>

                    {newCategory === 'Kustom' && (
                        <div className="animate-fadeIn">
                          <label className="block text-[10px] sm:text-xs font-bold text-gray-400 uppercase mb-1 tracking-widest">Nama Kategori Baru</label>
                          <input 
                            type="text" 
                            onChange={e => setNewCategory(e.target.value)}
                            placeholder="Ketik kategori baru..."
                            className="mt-1 block w-full border border-orange-200 bg-orange-50/30 rounded-xl py-3 px-4 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:bg-white transition-all text-sm font-medium min-h-[44px]"
                          />
                        </div>
                    )}

                    <div>
                      <label className="block text-[10px] sm:text-xs font-bold text-gray-400 uppercase mb-1 tracking-widest">Harga (Rp)</label>
                      <input 
                        required 
                        type="number" 
                        value={newPrice} 
                        onChange={e=>setNewPrice(e.target.value)} 
                        placeholder="0"
                        className="mt-1 block w-full border border-gray-200 bg-gray-50 rounded-xl py-3 px-4 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all text-lg font-black min-h-[44px]" 
                      />
                    </div>
                    
                    <div>
                      <label className="block text-[10px] sm:text-xs font-bold text-gray-400 uppercase mb-1 tracking-widest">Deskripsi (Opsional)</label>
                      <textarea 
                        rows={3} 
                        value={newDescription} 
                        onChange={e=>setNewDescription(e.target.value)} 
                        placeholder="Contoh: Sesi 30 menit, gratis edit 5 foto"
                        className="mt-1 block w-full border border-gray-200 bg-gray-50 rounded-xl py-3 px-4 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all text-sm font-medium"
                      ></textarea>
                    </div>
                </div>
                
                <div className="bg-gray-50/80 px-5 sm:px-8 py-4 border-t border-gray-100 flex flex-col sm:flex-row-reverse gap-3 shrink-0">
                  <button 
                    type="submit" 
                    className="w-full inline-flex justify-center items-center gap-2 rounded-xl shadow-lg shadow-blue-200 px-6 py-3.5 bg-blue-600 text-sm font-bold text-white hover:bg-blue-700 transition-all active:scale-95 min-h-[44px]"
                  >
                    {editingId ? 'Simpan Perubahan' : 'Simpan Produk'}
                  </button>
                  <button 
                    type="button" 
                    onClick={() => setIsModalOpen(false)} 
                    className="w-full inline-flex justify-center rounded-xl border border-gray-200 px-6 py-3.5 bg-white text-sm font-bold text-gray-500 hover:bg-gray-100 transition-all min-h-[44px]"
                  >
                    Batal
                  </button>
                </div>
              </form>
          </div>
        </div>
      )}
      {/* Category Management Modal */}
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
          selectedCategory={selectedCategory === 'Semua' ? '' : selectedCategory}
          onSelectCategory={(cat) => setSelectedCategory(cat)}
          quickTemplates={quickTemplates}
        />
      )}
    </div>
  );

};

export default ProductManagement;
