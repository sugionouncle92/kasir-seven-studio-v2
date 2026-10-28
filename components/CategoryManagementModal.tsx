import React, { useState, useMemo } from 'react';
import { Product, QuickTransactionTemplate } from '../types';
import { formatRupiah } from '../utils/formatter';

interface CategoryManagementModalProps {
  isOpen: boolean;
  onClose: () => void;
  categories: string[];
  products: Product[];
  categoryCounts: Record<string, number>;
  onAddCategory: (categoryName: string) => Promise<void> | void;
  onEditCategory: (oldName: string, newName: string) => Promise<void> | void;
  onDeleteCategory: (categoryName: string, skipConfirm?: boolean) => Promise<boolean | void> | boolean | void;
  onAddSubcategory: (categoryName: string, subcategoryName: string, price: number) => Promise<void> | void;
  onEditSubcategory: (product: Product, newName: string, newPrice: number) => Promise<void> | void;
  onDeleteSubcategory: (product: Product) => Promise<void> | void;
  selectedCategory?: string;
  onSelectCategory?: (categoryName: string) => void;
  quickTemplates?: QuickTransactionTemplate[];
  activeTransactionCategories?: string[];
}

export const CategoryManagementModal: React.FC<CategoryManagementModalProps> = ({
  isOpen,
  onClose,
  categories,
  products,
  categoryCounts,
  onAddCategory,
  onEditCategory,
  onDeleteCategory,
  onAddSubcategory,
  onEditSubcategory,
  onDeleteSubcategory,
  selectedCategory,
  onSelectCategory,
  quickTemplates = [],
  activeTransactionCategories = []
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  
  // Category Add State
  const [isAddingCategory, setIsAddingCategory] = useState(false);
  const [newCatName, setNewCatName] = useState('');

  // Category Edit State
  const [editingCatName, setEditingCatName] = useState<string | null>(null);
  const [catEditInput, setCatEditInput] = useState('');

  // Subcategory Expand State (Set of category names currently expanded)
  const [expandedCategories, setExpandedCategories] = useState<Record<string, boolean>>({});

  // Subcategory Add State
  const [addingSubcatFor, setAddingSubcatFor] = useState<string | null>(null);
  const [newSubcatName, setNewSubcatName] = useState('');
  const [newSubcatPrice, setNewSubcatPrice] = useState('0');

  // Subcategory Edit State
  const [editingSubcatId, setEditingSubcatId] = useState<string | null>(null);
  const [editSubcatName, setEditSubcatName] = useState('');
  const [editSubcatPrice, setEditSubcatPrice] = useState('0');

  if (!isOpen) return null;

  const toggleExpand = (cat: string) => {
    setExpandedCategories(prev => ({
      ...prev,
      [cat]: !prev[cat]
    }));
  };

  // Filter categories by search query (matches category name or child subcategory name)
  const filteredCategories = useMemo(() => {
    if (!searchQuery.trim()) return categories;
    const query = searchQuery.toLowerCase().trim();
    return categories.filter(cat => {
      const matchCat = cat.toLowerCase().includes(query);
      const matchSub = products.some(
        p => (p.category?.trim().toLowerCase() === cat.trim().toLowerCase()) && p.name.toLowerCase().includes(query)
      );
      return matchCat || matchSub;
    });
  }, [categories, products, searchQuery]);

  // Helper to check safety conditions for deleting a category
  const checkCategorySafety = (catName: string) => {
    const norm = catName.trim().toLowerCase();
    
    // 1. Actual subcategories/products count (safety rule 1 & 2)
    const actualProducts = products.filter(p => (p.category?.trim().toLowerCase() === norm));
    const subcatsCount = actualProducts.length;

    // 2. Used in templates/packages (safety rule 3)
    const usedInTemplates = (quickTemplates || []).filter(t => 
      t.items?.some(i => (i.category?.trim().toLowerCase() === norm))
    );

    // 3. Currently active in transaction (safety rule 4 & 5)
    const isCurrentlyActiveInTx = (activeTransactionCategories || []).some(
      c => c.trim().toLowerCase() === norm
    );

    const isSafeToDelete = subcatsCount === 0 && usedInTemplates.length === 0 && !isCurrentlyActiveInTx;

    let reason = '';
    if (subcatsCount > 0) {
      reason = `Memiliki ${subcatsCount} produk/layanan`;
    } else if (usedInTemplates.length > 0) {
      reason = `Digunakan di ${usedInTemplates.length} template/paket (${usedInTemplates.map(t => t.name).join(', ')})`;
    } else if (isCurrentlyActiveInTx) {
      reason = 'Sedang aktif digunakan pada transaksi yang berjalan';
    }

    return {
      subcatsCount,
      usedInTemplates,
      isCurrentlyActiveInTx,
      isSafeToDelete,
      reason
    };
  };

  // Safe empty categories eligible for bulk deletion (subcatsCount === 0 and safe)
  const safeEmptyCategories = useMemo(() => {
    return categories.filter(cat => {
      const { isSafeToDelete } = checkCategorySafety(cat);
      return isSafeToDelete;
    });
  }, [categories, products, quickTemplates, activeTransactionCategories]);

  // Total empty categories (subcatsCount === 0)
  const totalEmptyCategoriesCount = useMemo(() => {
    return categories.filter(cat => {
      const norm = cat.trim().toLowerCase();
      return !products.some(p => (p.category?.trim().toLowerCase() === norm));
    }).length;
  }, [categories, products]);

  // Handle Bulk Deletion of Empty Categories
  const handleBulkDeleteEmptyCategories = async () => {
    if (safeEmptyCategories.length === 0) {
      if (totalEmptyCategoriesCount > 0) {
        alert(`Terdapat ${totalEmptyCategoriesCount} kategori dengan 0 subkategori, namun seluruhnya sedang digunakan di template tersimpan atau transaksi aktif sehingga dipertahankan demi keamanan data.`);
      } else {
        alert("Tidak ada kategori kosong untuk dihapus.");
      }
      return;
    }

    const categoryListText = safeEmptyCategories.map(c => `• ${c}`).join('\n');
    const confirmMessage = `Ditemukan ${safeEmptyCategories.length} kategori tanpa subkategori/layanan:\n\n${categoryListText}\n\nKategori di atas tidak memiliki produk dan tidak terhubung ke template maupun transaksi aktif.\n\nApakah Anda yakin ingin menghapus ${safeEmptyCategories.length} kategori kosong ini secara permanen?`;

    const userConfirmed = window.confirm(confirmMessage);
    if (!userConfirmed) return;

    let deletedCount = 0;
    const retainedList: { name: string; reason: string }[] = [];

    for (const cat of safeEmptyCategories) {
      try {
        const result = await onDeleteCategory(cat, true);
        if (result !== false) {
          deletedCount++;
        } else {
          retainedList.push({ name: cat, reason: 'Ditolak oleh sistem' });
        }
      } catch (err) {
        retainedList.push({ name: cat, reason: 'Terjadi kendala teknis' });
      }
    }

    // Check unsafe empty categories that were retained
    categories.forEach(cat => {
      const norm = cat.trim().toLowerCase();
      const hasProd = products.some(p => (p.category?.trim().toLowerCase() === norm));
      if (!hasProd && !safeEmptyCategories.includes(cat)) {
        const check = checkCategorySafety(cat);
        retainedList.push({ name: cat, reason: check.reason });
      }
    });

    let summary = `Pembersihan Selesai!\n\n• Berhasil dihapus: ${deletedCount} kategori kosong.`;
    if (retainedList.length > 0) {
      summary += `\n\n• Dipertahankan (${retainedList.length} kategori):\n` + 
        retainedList.map(r => `  - ${r.name}: ${r.reason}`).join('\n');
    }

    alert(summary);
  };

  // Handle Single Category Deletion
  const handleSingleDeleteCategory = async (cat: string) => {
    const safety = checkCategorySafety(cat);

    // Rule 1 & 2: Kategori dengan produk/subkategori
    if (safety.subcatsCount > 0) {
      alert(`Kategori "${cat}" tidak dapat dihapus karena masih memiliki ${safety.subcatsCount} subkategori/layanan. Hapus atau pindahkan subkategori terlebih dahulu.`);
      return;
    }

    // Rule 4 & 5: Kategori yang sedang digunakan transaksi aktif
    if (safety.isCurrentlyActiveInTx) {
      alert(`Kategori "${cat}" sedang aktif digunakan pada transaksi yang berjalan. Selesaikan atau batalkan transaksi terlebih dahulu sebelum menghapus kategori ini.`);
      return;
    }

    // Rule 3: Kategori digunakan oleh template/paket
    if (safety.usedInTemplates.length > 0) {
      const proceed = window.confirm(
        `Peringatan: Kategori "${cat}" digunakan dalam ${safety.usedInTemplates.length} template/paket (${safety.usedInTemplates.map(t => t.name).join(', ')}).\n\nApakah Anda tetap ingin menghapus kategori ini dari daftar pilihan?`
      );
      if (!proceed) return;
    } else {
      // Safe confirmation for 0-subcategory category
      const proceed = window.confirm(
        `Kategori "${cat}" memiliki 0 subkategori.\n\nApakah Anda yakin ingin menghapus kategori ini secara permanen?`
      );
      if (!proceed) return;
    }

    await onDeleteCategory(cat, false);
  };

  // Handle Add Category
  const handleSaveAddCategory = async () => {
    const trimmed = newCatName.trim();
    if (!trimmed) {
      alert("Nama kategori tidak boleh kosong.");
      return;
    }
    const exists = categories.some(c => c.trim().toLowerCase() === trimmed.toLowerCase());
    if (exists) {
      alert(`Kategori "${trimmed}" sudah tersedia.`);
      return;
    }
    await onAddCategory(trimmed);
    setNewCatName('');
    setIsAddingCategory(false);
    // Auto expand newly added category
    setExpandedCategories(prev => ({ ...prev, [trimmed]: true }));
  };

  // Handle Edit Category Name
  const handleStartEditCategory = (cat: string) => {
    setEditingCatName(cat);
    setCatEditInput(cat);
  };

  const handleSaveEditCategory = async (oldCat: string) => {
    const trimmed = catEditInput.trim();
    if (!trimmed) {
      alert("Nama kategori tidak boleh kosong.");
      return;
    }
    if (trimmed.toLowerCase() !== oldCat.toLowerCase()) {
      const exists = categories.some(c => c.trim().toLowerCase() === trimmed.toLowerCase());
      if (exists) {
        alert(`Kategori "${trimmed}" sudah tersedia.`);
        return;
      }
    }
    await onEditCategory(oldCat, trimmed);
    setEditingCatName(null);
    setCatEditInput('');
  };

  // Handle Add Subcategory
  const handleSaveAddSubcat = async (categoryName: string) => {
    const trimmed = newSubcatName.trim();
    if (!trimmed) {
      alert("Nama subkategori tidak boleh kosong.");
      return;
    }
    const catNorm = categoryName.trim().toLowerCase();
    const exists = products.some(
      p => (p.category?.trim().toLowerCase() === catNorm) && p.name.trim().toLowerCase() === trimmed.toLowerCase()
    );
    if (exists) {
      alert(`Subkategori "${trimmed}" sudah ada dalam kategori "${categoryName}".`);
      return;
    }

    const priceNum = Math.max(0, parseInt(newSubcatPrice) || 0);
    await onAddSubcategory(categoryName, trimmed, priceNum);
    setNewSubcatName('');
    setNewSubcatPrice('0');
    setAddingSubcatFor(null);
  };

  // Handle Edit Subcategory
  const handleStartEditSubcat = (prod: Product) => {
    setEditingSubcatId(prod.id);
    setEditSubcatName(prod.name);
    setEditSubcatPrice(String(prod.price || 0));
  };

  const handleSaveEditSubcat = async (prod: Product) => {
    const trimmed = editSubcatName.trim();
    if (!trimmed) {
      alert("Nama subkategori tidak boleh kosong.");
      return;
    }
    const priceNum = Math.max(0, parseInt(editSubcatPrice) || 0);
    await onEditSubcategory(prod, trimmed, priceNum);
    setEditingSubcatId(null);
    setEditSubcatName('');
    setEditSubcatPrice('0');
  };

  return (
    <div className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-4 overflow-y-auto animate-fadeIn">
      <div 
        className="bg-white dark:bg-gray-800 w-full max-w-3xl rounded-2xl shadow-2xl flex flex-col max-h-[92vh] overflow-hidden border border-gray-100 dark:border-gray-700"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-600 to-indigo-700 px-4 sm:px-6 py-4 text-white flex justify-between items-center shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white/10 rounded-xl">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-bold leading-tight">Kelola Kategori & Subkategori</h3>
              <p className="text-xs text-blue-100">Ubah nama, tambah, atau hapus kategori dan subkategori studio</p>
            </div>
          </div>
          <button 
            type="button" 
            onClick={onClose} 
            className="p-1.5 text-white/80 hover:text-white hover:bg-white/10 rounded-full transition-colors min-w-[36px] min-h-[36px] flex items-center justify-center"
            title="Tutup Modal"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Action Bar (Search & Tambah Kategori) */}
        <div className="p-3.5 sm:p-4 bg-gray-50 dark:bg-gray-900 border-b border-gray-200 dark:border-gray-700 space-y-3 shrink-0">
          <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center justify-between">
            {/* Search Input */}
            <div className="relative flex-1">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari kategori atau subkategori..."
                className="w-full pl-9 pr-3 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-xl text-xs sm:text-sm text-gray-800 dark:text-gray-100 placeholder-gray-400 focus:ring-2 focus:ring-blue-500 outline-none min-h-[42px]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600"
                >
                  &times;
                </button>
              )}
            </div>

            {/* Actions: Bulk Delete & Tambah Kategori Button */}
            <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap shrink-0">
              {safeEmptyCategories.length > 0 && !isAddingCategory && (
                <button
                  type="button"
                  onClick={handleBulkDeleteEmptyCategories}
                  className="px-3.5 py-2.5 bg-rose-50 hover:bg-rose-100 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300 border border-rose-300 dark:border-rose-800 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition-colors shadow-2xs min-h-[42px] shrink-0"
                  title={`Bersihkan ${safeEmptyCategories.length} kategori tanpa subkategori yang aman dihapus`}
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-rose-600 dark:text-rose-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                  <span>Hapus Kategori Kosong ({safeEmptyCategories.length})</span>
                </button>
              )}

              {!isAddingCategory && (
                <button
                  type="button"
                  onClick={() => {
                    setIsAddingCategory(true);
                    setNewCatName('');
                  }}
                  className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition-colors shadow-2xs min-h-[42px] shrink-0"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
                  </svg>
                  <span>+ Tambah Kategori</span>
                </button>
              )}
            </div>
          </div>

          {/* Inline Add Category Form */}
          {isAddingCategory && (
            <div className="bg-white dark:bg-gray-800 p-3 sm:p-3.5 rounded-xl border border-blue-200 dark:border-blue-700 shadow-sm space-y-2.5 animate-fadeIn">
              <div className="text-xs font-bold text-blue-900 dark:text-blue-300 flex items-center gap-1.5">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                <span>Tambah Kategori Baru</span>
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleSaveAddCategory();
                    } else if (e.key === 'Escape') {
                      setIsAddingCategory(false);
                    }
                  }}
                  placeholder="Masukkan nama kategori baru..."
                  className="flex-1 border border-blue-300 dark:border-gray-600 bg-white dark:bg-gray-900 rounded-lg px-3 py-2 text-xs sm:text-sm text-gray-800 dark:text-gray-100 placeholder-gray-400 focus:ring-2 focus:ring-blue-500 outline-none min-h-[42px]"
                  autoFocus
                />
                <div className="flex gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleSaveAddCategory}
                    disabled={!newCatName.trim()}
                    className="flex-1 sm:flex-none px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold disabled:opacity-50 min-h-[42px] transition-colors"
                  >
                    Simpan
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsAddingCategory(false);
                      setNewCatName('');
                    }}
                    className="px-3.5 py-2 border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 hover:bg-gray-100 rounded-lg text-xs font-bold min-h-[42px] transition-colors"
                  >
                    Batal
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Content: Categories & Subcategories List */}
        <div className="p-3.5 sm:p-5 overflow-y-auto space-y-3 divide-y-0 flex-1">
          {filteredCategories.length === 0 ? (
            <div className="text-center py-12 text-gray-400 dark:text-gray-500 text-xs sm:text-sm italic border border-dashed border-gray-200 dark:border-gray-700 rounded-2xl bg-gray-50/50">
              {searchQuery ? `Tidak ada kategori atau subkategori yang cocok dengan "${searchQuery}".` : 'Belum ada kategori tersedia.'}
            </div>
          ) : (
            filteredCategories.map((cat) => {
              const catNorm = cat.trim().toLowerCase();
              const subcats = products.filter(
                p => (p.category?.trim().toLowerCase() === catNorm)
              );
              const isExpanded = !!expandedCategories[cat];
              const isEditingThisCat = editingCatName === cat;
              const isAddingSubcat = addingSubcatFor === cat;
              const isCurrentActive = selectedCategory?.trim().toLowerCase() === catNorm;

              return (
                <div 
                  key={cat} 
                  className={`border rounded-xl transition-all duration-200 overflow-hidden ${
                    isCurrentActive 
                      ? 'border-blue-300 dark:border-blue-700 bg-blue-50/30 dark:bg-blue-950/20 shadow-2xs' 
                      : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800'
                  }`}
                >
                  {/* Category Header Row */}
                  <div className="p-3 sm:p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    {/* Left: Category Title / Edit Input */}
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <div className="p-2 bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 rounded-lg shrink-0">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
                        </svg>
                      </div>

                      {isEditingThisCat ? (
                        <div className="flex-1 flex gap-2 items-center">
                          <input
                            type="text"
                            value={catEditInput}
                            onChange={(e) => setCatEditInput(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                handleSaveEditCategory(cat);
                              } else if (e.key === 'Escape') {
                                setEditingCatName(null);
                              }
                            }}
                            className="flex-1 border border-blue-400 rounded-lg px-2.5 py-1.5 text-xs sm:text-sm font-bold text-gray-800 dark:text-white outline-none focus:ring-2 focus:ring-blue-500 min-h-[38px] bg-white dark:bg-gray-900"
                            autoFocus
                          />
                          <button
                            type="button"
                            onClick={() => handleSaveEditCategory(cat)}
                            className="px-3 py-1.5 bg-blue-600 text-white rounded-lg text-xs font-bold hover:bg-blue-700 min-h-[38px] shrink-0"
                          >
                            Simpan
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingCatName(null)}
                            className="px-2.5 py-1.5 border border-gray-300 text-gray-600 rounded-lg text-xs font-bold hover:bg-gray-100 min-h-[38px] shrink-0"
                          >
                            Batal
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2 truncate">
                          <span className="font-bold text-sm sm:text-base text-gray-800 dark:text-gray-100 truncate">
                            {cat}
                          </span>
                          {subcats.length === 0 ? (
                            <span className="text-[10px] sm:text-xs font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-900/40 dark:text-amber-300 dark:border-amber-800 shrink-0">
                              0 subkategori
                            </span>
                          ) : (
                            <span className="text-[10px] sm:text-xs font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 dark:bg-blue-900/50 dark:text-blue-300 dark:border-blue-800 shrink-0">
                              {subcats.length} subkategori
                            </span>
                          )}
                          {isCurrentActive && (
                            <span className="text-[10px] bg-emerald-100 text-emerald-800 border border-emerald-200 font-bold px-2 py-0.5 rounded-full shrink-0">
                              Aktif di Transaksi
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Right: Category Action Buttons */}
                    {!isEditingThisCat && (
                      <div className="flex items-center gap-1.5 flex-wrap shrink-0">
                        {/* Pilih Kategori untuk transaksi */}
                        {onSelectCategory && !isCurrentActive && (
                          <button
                            type="button"
                            onClick={() => {
                              onSelectCategory(cat);
                              onClose();
                            }}
                            className="px-2.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-lg text-xs font-bold transition-colors min-h-[36px] flex items-center gap-1"
                            title="Gunakan kategori ini di transaksi"
                          >
                            <span>Pilih</span>
                          </button>
                        )}

                        {/* Edit Nama */}
                        <button
                          type="button"
                          onClick={() => handleStartEditCategory(cat)}
                          className="px-2.5 py-1.5 border border-gray-300 hover:bg-gray-100 text-gray-700 dark:text-gray-200 dark:border-gray-600 rounded-lg text-xs font-bold transition-colors min-h-[36px] flex items-center gap-1"
                          title="Ubah Nama Kategori"
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                          </svg>
                          <span className="hidden sm:inline">Edit Nama</span>
                        </button>

                        {/* + Tambah Subkategori */}
                        <button
                          type="button"
                          onClick={() => {
                            setExpandedCategories(prev => ({ ...prev, [cat]: true }));
                            setAddingSubcatFor(cat);
                            setNewSubcatName('');
                            setNewSubcatPrice('0');
                          }}
                          className="px-2.5 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-lg text-xs font-bold transition-colors min-h-[36px] flex items-center gap-1"
                          title="Tambah Subkategori"
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
                          </svg>
                          <span>+ Subkategori</span>
                        </button>

                        {/* Kelola / Expand Subkategori */}
                        <button
                          type="button"
                          onClick={() => toggleExpand(cat)}
                          className={`px-2.5 py-1.5 border rounded-lg text-xs font-bold transition-colors min-h-[36px] flex items-center gap-1 ${
                            isExpanded 
                              ? 'bg-blue-600 text-white border-blue-600' 
                              : 'bg-white hover:bg-gray-50 text-gray-700 border-gray-300 dark:bg-gray-700 dark:text-gray-200'
                          }`}
                          title={isExpanded ? "Tutup Subkategori" : "Buka Subkategori"}
                        >
                          <span>Kelola Subkategori</span>
                          <svg xmlns="http://www.w3.org/2000/svg" className={`h-3.5 w-3.5 transition-transform ${isExpanded ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                          </svg>
                        </button>

                        {/* Hapus Kategori */}
                        <button
                          type="button"
                          onClick={() => handleSingleDeleteCategory(cat)}
                          className={`p-2 rounded-lg transition-colors min-h-[36px] min-w-[36px] flex items-center justify-center ${
                            subcats.length === 0
                              ? 'text-rose-600 hover:text-rose-700 hover:bg-rose-50 border border-rose-300 bg-rose-50/40 dark:bg-rose-950/30 dark:border-rose-800'
                              : 'text-red-600 hover:text-red-700 hover:bg-red-50 border border-red-200 dark:border-gray-700'
                          }`}
                          title={subcats.length === 0 ? `Hapus Kategori Kosong "${cat}"` : `Hapus Kategori "${cat}"`}
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Expanded Subcategory Panel */}
                  {isExpanded && (
                    <div className="border-t border-gray-200 dark:border-gray-700 bg-gray-50/60 dark:bg-gray-900/40 p-3 sm:p-4 space-y-3 animate-fadeIn">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-gray-600 dark:text-gray-400 uppercase tracking-wider">
                          Daftar Subkategori untuk "{cat}"
                        </span>
                        {!isAddingSubcat && (
                          <button
                            type="button"
                            onClick={() => {
                              setAddingSubcatFor(cat);
                              setNewSubcatName('');
                              setNewSubcatPrice('0');
                            }}
                            className="text-xs font-bold text-blue-600 hover:text-blue-800 flex items-center gap-1 min-h-[30px] px-2 py-0.5 rounded hover:bg-blue-50"
                          >
                            + Tambah Subkategori
                          </button>
                        )}
                      </div>

                      {/* Inline Add Subcategory Form */}
                      {isAddingSubcat && (
                        <div className="bg-white dark:bg-gray-800 p-3 rounded-xl border border-blue-200 dark:border-blue-700 shadow-xs space-y-2.5 animate-fadeIn">
                          <div className="text-xs font-bold text-blue-900 dark:text-blue-300">
                            Tambah Subkategori Baru ke "{cat}":
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                            <div className="sm:col-span-2">
                              <label className="block text-[10px] font-bold text-gray-500 mb-0.5">Nama Subkategori</label>
                              <input
                                type="text"
                                value={newSubcatName}
                                onChange={(e) => setNewSubcatName(e.target.value)}
                                placeholder="Cth: Pas Foto 3x4, Cetak 4R, Foto Grup..."
                                className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-1.5 text-xs sm:text-sm text-gray-800 dark:text-white outline-none focus:ring-2 focus:ring-blue-500 min-h-[40px]"
                                autoFocus
                              />
                            </div>
                            <div>
                              <label className="block text-[10px] font-bold text-gray-500 mb-0.5">Harga Standar (Rp)</label>
                              <input
                                type="number"
                                value={newSubcatPrice}
                                onChange={(e) => setNewSubcatPrice(e.target.value)}
                                placeholder="0"
                                className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-1.5 text-xs sm:text-sm text-gray-800 dark:text-white outline-none focus:ring-2 focus:ring-blue-500 min-h-[40px] font-bold"
                              />
                            </div>
                          </div>
                          <div className="flex gap-2 justify-end">
                            <button
                              type="button"
                              onClick={() => handleSaveAddSubcat(cat)}
                              disabled={!newSubcatName.trim()}
                              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold disabled:opacity-50 min-h-[38px] transition-colors"
                            >
                              Simpan Subkategori
                            </button>
                            <button
                              type="button"
                              onClick={() => setAddingSubcatFor(null)}
                              className="px-3.5 py-2 border border-gray-300 text-gray-600 rounded-lg text-xs font-bold hover:bg-gray-100 min-h-[38px] transition-colors"
                            >
                              Batal
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Subcategories List */}
                      {subcats.length === 0 ? (
                        <div className="p-4 text-center text-xs text-amber-800 bg-amber-50/80 border border-amber-200 rounded-xl space-y-1.5">
                          <p className="font-semibold">Belum ada subkategori untuk kategori ini.</p>
                          <p className="text-[11px] text-amber-700">Klik tombol di atas untuk menambahkan subkategori pertama.</p>
                        </div>
                      ) : (
                        <div className="divide-y divide-gray-200 dark:divide-gray-700 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden shadow-2xs">
                          {subcats.map((p) => {
                            const isEditingThisSub = editingSubcatId === p.id;

                            return (
                              <div key={p.id} className="p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 hover:bg-gray-50/70 transition-colors">
                                {isEditingThisSub ? (
                                  <div className="flex-1 grid grid-cols-1 sm:grid-cols-3 gap-2 items-center">
                                    <input
                                      type="text"
                                      value={editSubcatName}
                                      onChange={(e) => setEditSubcatName(e.target.value)}
                                      placeholder="Nama subkategori"
                                      className="sm:col-span-2 border border-blue-400 rounded-lg px-2.5 py-1.5 text-xs sm:text-sm font-bold outline-none focus:ring-2 focus:ring-blue-500 min-h-[38px]"
                                      autoFocus
                                    />
                                    <div className="flex gap-1.5 items-center">
                                      <input
                                        type="number"
                                        value={editSubcatPrice}
                                        onChange={(e) => setEditSubcatPrice(e.target.value)}
                                        placeholder="Harga"
                                        className="w-24 border border-blue-400 rounded-lg px-2 py-1.5 text-xs font-bold outline-none min-h-[38px]"
                                      />
                                      <button
                                        type="button"
                                        onClick={() => handleSaveEditSubcat(p)}
                                        className="px-2.5 py-1.5 bg-blue-600 text-white rounded-lg text-xs font-bold hover:bg-blue-700 min-h-[38px] shrink-0"
                                      >
                                        Simpan
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setEditingSubcatId(null)}
                                        className="px-2 py-1.5 border border-gray-300 text-gray-600 rounded-lg text-xs font-bold hover:bg-gray-100 min-h-[38px] shrink-0"
                                      >
                                        &times;
                                      </button>
                                    </div>
                                  </div>
                                ) : (
                                  <>
                                    <div className="flex items-center gap-2 min-w-0 pr-2">
                                      <span className="w-1.5 h-1.5 rounded-full bg-blue-500 shrink-0"></span>
                                      <span className="font-semibold text-xs sm:text-sm text-gray-800 dark:text-gray-100 truncate">
                                        {p.name}
                                      </span>
                                      <span className="text-xs font-bold text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-900/30 px-2 py-0.5 rounded-md shrink-0">
                                        {formatRupiah(p.price)}
                                      </span>
                                    </div>

                                    <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-auto">
                                      {/* Edit Subcategory */}
                                      <button
                                        type="button"
                                        onClick={() => handleStartEditSubcat(p)}
                                        className="px-2.5 py-1 border border-gray-300 hover:bg-gray-100 text-gray-700 rounded-lg text-xs font-bold transition-colors min-h-[32px] flex items-center gap-1"
                                        title="Edit Subkategori"
                                      >
                                        <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                        </svg>
                                        <span>Edit</span>
                                      </button>

                                      {/* Hapus Subcategory */}
                                      <button
                                        type="button"
                                        onClick={() => onDeleteSubcategory(p)}
                                        className="p-1.5 text-red-600 hover:text-red-700 hover:bg-red-50 border border-red-200 rounded-lg transition-colors min-h-[32px] min-w-[32px] flex items-center justify-center"
                                        title={`Hapus Subkategori "${p.name}"`}
                                      >
                                        <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                        </svg>
                                      </button>
                                    </div>
                                  </>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Modal Footer */}
        <div className="bg-gray-50 dark:bg-gray-900 px-4 sm:px-6 py-3.5 border-t border-gray-200 dark:border-gray-700 flex justify-between items-center shrink-0">
          <div className="text-xs text-gray-500">
            Total <strong>{categories.length}</strong> kategori tersedia
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 bg-gray-800 hover:bg-gray-900 text-white rounded-xl text-xs sm:text-sm font-bold min-h-[42px] transition-colors shadow-xs"
          >
            Selesai / Tutup
          </button>
        </div>
      </div>
    </div>
  );
};

export default CategoryManagementModal;
