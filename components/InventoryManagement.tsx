import React, { useState } from 'react';
import { InventoryItem } from '../types';

interface InventoryManagementProps {
  items: InventoryItem[];
  onAddItem: (item: InventoryItem) => void;
  onUpdateItem: (item: InventoryItem) => void;
  onDeleteItem: (id: string) => void;
}

const InventoryManagement: React.FC<InventoryManagementProps> = ({ items, onAddItem, onUpdateItem, onDeleteItem }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Form State
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState('Kertas');
  const [newStock, setNewStock] = useState('');
  const [newUnit, setNewUnit] = useState('Pcs');
  const [newMinStock, setNewMinStock] = useState('5');

  // Stats
  const totalItems = items.length;
  const lowStockItems = items.filter(i => i.stock <= i.minStock).length;

  // Filter
  const filteredItems = items.filter(i => 
    i.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    i.category.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleAddNewClick = () => {
      setEditingId(null);
      setNewName('');
      setNewCategory('Kertas');
      setNewStock('');
      setNewUnit('Pcs');
      setNewMinStock('5');
      setIsModalOpen(true);
  };

  const handleEditClick = (item: InventoryItem) => {
      setEditingId(item.id);
      setNewName(item.name);
      setNewCategory(item.category);
      setNewStock(item.stock.toString());
      setNewUnit(item.unit);
      setNewMinStock(item.minStock.toString());
      setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName || !newStock) return;

    const itemPayload: InventoryItem = {
      id: editingId || `inv-${Date.now()}`,
      name: newName,
      category: newCategory,
      stock: parseInt(newStock),
      unit: newUnit,
      minStock: parseInt(newMinStock)
    };

    if (editingId) {
        onUpdateItem(itemPayload);
    } else {
        onAddItem(itemPayload);
    }
    
    // Reset
    setNewName('');
    setNewStock('');
    setEditingId(null);
    setIsModalOpen(false);
  };

  return (
    <div className="p-3 sm:p-6 md:p-8 h-full max-h-full flex flex-col bg-gray-50/30 overflow-hidden sm:overflow-y-auto pb-20 sm:pb-8">
       {/* Header */}
       <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-4 sm:mb-5 gap-3 shrink-0">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-gray-800">Inventaris Studio</h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-0.5">Kelola stok kertas, tinta, bingkai, dan perlengkapan lainnya.</p>
        </div>
        
        <div className="flex flex-col sm:flex-row gap-2.5 w-full sm:w-auto">
           <div className="relative w-full sm:w-64">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
            <input
              type="text"
              className="block w-full pl-9 pr-3 py-2.5 border border-gray-300 rounded-xl leading-5 bg-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 text-xs sm:text-sm min-h-[44px]"
              placeholder="Cari item..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <button 
            type="button"
            onClick={handleAddNewClick}
            className="bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 whitespace-nowrap shadow-sm min-h-[44px]"
          >
            <span>+</span> Tambah Item
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 gap-3 sm:gap-6 mb-4 sm:mb-5 shrink-0">
        {/* Total Item Card */}
        <div className="bg-white p-3.5 sm:p-5 rounded-2xl border border-gray-200 shadow-sm flex items-center gap-3 sm:gap-4">
           <div className="bg-blue-50 p-2.5 sm:p-3 rounded-xl text-blue-600 shrink-0">
             <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 sm:h-8 sm:w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
             </svg>
           </div>
           <div>
             <div className="text-[10px] sm:text-xs font-medium text-gray-500 uppercase">Total Item</div>
             <div className="text-xl sm:text-3xl font-bold text-gray-800">{totalItems}</div>
           </div>
        </div>

         {/* Low Stock Card */}
         <div className="bg-white p-3.5 sm:p-5 rounded-2xl border border-gray-200 shadow-sm flex items-center gap-3 sm:gap-4">
           <div className={`p-2.5 sm:p-3 rounded-xl shrink-0 ${lowStockItems > 0 ? 'bg-red-50 text-red-600' : 'bg-green-50 text-green-600'}`}>
             {lowStockItems > 0 ? (
               <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 sm:h-8 sm:w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
               </svg>
             ) : (
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 sm:h-8 sm:w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
             )}
           </div>
           <div>
             <div className="text-[10px] sm:text-xs font-medium text-gray-500 uppercase">Stok Menipis</div>
             <div className="text-xl sm:text-3xl font-bold text-gray-800 flex items-center gap-1">
                 {lowStockItems}
                 <span className="text-xs font-normal text-gray-400 hidden sm:inline">Item</span>
             </div>
           </div>
        </div>
      </div>

      {/* Table / Card Section */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm flex-1 min-h-0 sm:min-h-fit overflow-hidden flex flex-col">
        {/* Desktop Table View */}
        <div className="hidden sm:block overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Nama Item</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Kategori</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Jumlah Stok</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Satuan</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-4 text-right text-xs font-semibold text-gray-500 uppercase tracking-wider">Aksi</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-20 text-center">
                    <div className="flex flex-col items-center justify-center text-gray-300">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16 mb-4 opacity-20" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                      </svg>
                      <span className="text-sm">Item tidak ditemukan.</span>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredItems.map((item) => {
                    const isLowStock = item.stock <= item.minStock;
                    return (
                        <tr key={item.id} className="hover:bg-gray-50 transition-colors">
                            <td className="px-6 py-4 text-sm font-medium text-gray-900">{item.name}</td>
                            <td className="px-6 py-4 text-sm text-gray-600">
                            <span className="bg-gray-100 text-gray-700 px-2 py-1 rounded text-xs">{item.category}</span>
                            </td>
                            <td className="px-6 py-4 text-sm font-bold text-gray-900">{item.stock}</td>
                            <td className="px-6 py-4 text-sm text-gray-600">{item.unit}</td>
                            <td className="px-6 py-4">
                                <span className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${
                                    isLowStock 
                                    ? 'bg-red-100 text-red-800' 
                                    : 'bg-green-100 text-green-800'
                                }`}>
                                    {isLowStock ? 'Menipis' : 'Aman'}
                                </span>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                <div className="flex justify-end gap-2">
                                    <button 
                                        type="button"
                                        onClick={() => handleEditClick(item)}
                                        className="text-indigo-600 hover:text-indigo-900 bg-indigo-50 hover:bg-indigo-100 px-3 py-1.5 rounded-lg transition-colors min-h-[36px]"
                                    >
                                        Edit
                                    </button>
                                    <button 
                                        type="button"
                                        onClick={() => onDeleteItem(item.id)}
                                        className="text-red-600 hover:text-red-900 bg-red-50 hover:bg-red-100 px-3 py-1.5 rounded-lg transition-colors min-h-[36px]"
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
          {filteredItems.length === 0 ? (
            <div className="p-8 text-center text-gray-400 text-xs italic">
              Item tidak ditemukan.
            </div>
          ) : (
            filteredItems.map((item) => {
              const isLowStock = item.stock <= item.minStock;
              return (
                <div key={item.id} className="p-4 space-y-2 bg-white">
                  <div className="flex justify-between items-start gap-2">
                    <div>
                      <h3 className="font-bold text-gray-900 text-sm">{item.name}</h3>
                      <span className="inline-block mt-1 bg-gray-100 text-gray-600 px-2 py-0.5 rounded text-[10px]">
                        {item.category}
                      </span>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-black text-gray-900">{item.stock} <span className="text-xs font-normal text-gray-500">{item.unit}</span></div>
                      <span className={`inline-block mt-1 px-2 py-0.5 text-[10px] font-semibold rounded-full ${
                        isLowStock ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'
                      }`}>
                        {isLowStock ? 'Menipis' : 'Aman'}
                      </span>
                    </div>
                  </div>

                  <div className="flex justify-end gap-2 pt-2 border-t border-gray-50">
                    <button 
                      type="button"
                      onClick={() => handleEditClick(item)}
                      className="text-indigo-600 border border-indigo-200 px-3 py-1.5 rounded-xl text-xs font-bold hover:bg-indigo-50 min-h-[38px] flex items-center"
                    >
                      Edit
                    </button>
                    <button 
                      type="button"
                      onClick={() => onDeleteItem(item.id)}
                      className="text-red-500 border border-red-200 px-3 py-1.5 rounded-xl text-xs font-bold hover:bg-red-50 min-h-[38px] flex items-center"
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

       {/* Add/Edit Item Modal */}
       {isModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-gray-900/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
            <div className="bg-white w-full h-full sm:h-auto sm:max-h-[90vh] sm:max-w-lg sm:rounded-2xl shadow-xl flex flex-col overflow-hidden animate-fadeIn">
              <form onSubmit={handleSubmit} className="flex flex-col h-full sm:h-auto">
                <div className="bg-white px-5 py-4 border-b border-gray-100 flex justify-between items-center shrink-0">
                  <h3 className="text-base sm:text-lg font-bold text-gray-900">
                    {editingId ? 'Edit Item Inventaris' : 'Tambah Item Inventaris'}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="p-2 text-gray-400 hover:text-gray-600 rounded-full min-w-[44px] min-h-[44px] flex items-center justify-center"
                  >
                    &times;
                  </button>
                </div>

                <div className="p-5 sm:p-6 overflow-y-auto flex-1 space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Nama Item</label>
                    <input required type="text" value={newName} onChange={e=>setNewName(e.target.value)} className="mt-1 block w-full border border-gray-300 rounded-xl py-2.5 px-3 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm min-h-[44px]" />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                      <div>
                          <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Kategori</label>
                          <select value={newCategory} onChange={e=>setNewCategory(e.target.value)} className="mt-1 block w-full border border-gray-300 rounded-xl py-2.5 px-3 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm min-h-[44px]">
                              <option>Kertas</option>
                              <option>Tinta</option>
                              <option>Bingkai</option>
                              <option>Lainnya</option>
                          </select>
                      </div>
                      <div>
                          <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Satuan</label>
                          <select value={newUnit} onChange={e=>setNewUnit(e.target.value)} className="mt-1 block w-full border border-gray-300 rounded-xl py-2.5 px-3 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm min-h-[44px]">
                              <option>Pcs</option>
                              <option>Lembar</option>
                              <option>Botol</option>
                              <option>Set</option>
                              <option>Box</option>
                          </select>
                      </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                      <div>
                          <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Jumlah Stok</label>
                          <input required type="number" value={newStock} onChange={e=>setNewStock(e.target.value)} className="mt-1 block w-full border border-gray-300 rounded-xl py-2.5 px-3 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm min-h-[44px]" />
                      </div>
                      <div>
                          <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Batas Minimum</label>
                          <input required type="number" value={newMinStock} onChange={e=>setNewMinStock(e.target.value)} className="mt-1 block w-full border border-gray-300 rounded-xl py-2.5 px-3 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm min-h-[44px]" />
                      </div>
                  </div>
                </div>

                <div className="bg-gray-50 px-5 py-4 border-t border-gray-100 flex flex-col sm:flex-row-reverse gap-2.5 shrink-0">
                  <button type="submit" className="w-full inline-flex justify-center items-center rounded-xl border border-transparent shadow-sm px-4 py-3 bg-blue-600 text-sm font-bold text-white hover:bg-blue-700 active:scale-95 transition-all min-h-[44px]">
                    {editingId ? 'Simpan Perubahan' : 'Simpan Item'}
                  </button>
                  <button type="button" onClick={() => setIsModalOpen(false)} className="w-full inline-flex justify-center items-center rounded-xl border border-gray-300 shadow-sm px-4 py-3 bg-white text-sm font-bold text-gray-700 hover:bg-gray-50 min-h-[44px]">
                    Batal
                  </button>
                </div>
              </form>
            </div>
        </div>
      )}
    </div>
  );
};

export default InventoryManagement;