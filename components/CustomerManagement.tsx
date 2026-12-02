
import React, { useState, useMemo } from 'react';
import { Customer, Sale, StoreConfig } from '../types';
import { formatRupiah } from '../utils/formatter';
import { getReceiptContent, getReceiptStyles } from '../utils/printer';
import BluetoothPrintModal from './BluetoothPrintModal';

interface CustomerManagementProps {
  customers: Customer[];
  sales: Sale[];
  storeConfig: StoreConfig;
  onAddCustomer: (customer: Customer) => void;
  onDeleteCustomer: (id: string) => void;
  onPrintSale: (sale: Sale) => void;
}

const CustomerManagement: React.FC<CustomerManagementProps> = ({ customers, sales, storeConfig, onAddCustomer, onDeleteCustomer, onPrintSale }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Semua');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [viewHistoryCustomer, setViewHistoryCustomer] = useState<Customer | null>(null);
  const [viewReceiptSale, setViewReceiptSale] = useState<Sale | null>(null);
  const [isBluetoothModalOpen, setIsBluetoothModalOpen] = useState(false);

  // Form State
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newCategory, setNewCategory] = useState('Umum');

  // Stats
  const totalCustomers = customers.length;

  // Extract unique categories for filter pills
  const categories = useMemo(() => {
    const defaultCats = ['Semua', 'Umum', 'Member', 'Lembaga', 'Pelajar', 'VIP'];
    const existingCats = Array.from(new Set(customers.map(c => c.category).filter(Boolean))) as string[];
    return Array.from(new Set([...defaultCats, ...existingCats]));
  }, [customers]);

  // Filter
  const filteredCustomers = customers.filter(c => {
    const matchesSearch = c.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                         c.phone.includes(searchTerm) ||
                         (c.email && c.email.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesCategory = selectedCategory === 'Semua' || c.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const handleAddNew = () => {
    setEditingCustomer(null);
    setNewName('');
    setNewPhone('');
    setNewEmail('');
    setNewCategory('Umum');
    setIsModalOpen(true);
  };

  const handleEditClick = (customer: Customer) => {
    setEditingCustomer(customer);
    setNewName(customer.name);
    setNewPhone(customer.phone);
    setNewEmail(customer.email || '');
    setNewCategory(customer.category || 'Umum');
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName || !newPhone) return;

    const customerData: Customer = {
      id: editingCustomer ? editingCustomer.id : `cust-${Date.now()}`,
      name: newName,
      phone: newPhone,
      email: newEmail,
      category: newCategory
    };

    onAddCustomer(customerData);
    
    // Reset
    setNewName('');
    setNewPhone('');
    setNewEmail('');
    setNewCategory('Umum');
    setEditingCustomer(null);
    setIsModalOpen(false);
  };

  const getWhatsAppUrl = (phone: string) => {
    let cleanPhone = phone.replace(/\D/g, '');
    if (cleanPhone.startsWith('0')) {
        cleanPhone = '62' + cleanPhone.slice(1);
    }
    return `https://wa.me/${cleanPhone}`;
  };

  const getCustomerSales = (customer: Customer) => {
      const cPhone = customer.phone.replace(/\D/g, '');
      return sales.filter(s => {
          const sPhone = s.customerPhone?.replace(/\D/g, '') || '';
          if (cPhone && sPhone && cPhone === sPhone) return true;
          return s.customerName.toLowerCase() === customer.name.toLowerCase();
      });
  };

  const historySales = viewHistoryCustomer ? getCustomerSales(viewHistoryCustomer) : [];
  const totalSpend = historySales.reduce((acc, curr) => acc + curr.total, 0);

  return (
    <div className="p-3 sm:p-6 md:p-8 h-full max-h-full flex flex-col bg-gray-50/30 overflow-hidden sm:overflow-y-auto pb-20 sm:pb-8">
       {/* Header */}
       <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-4 sm:mb-5 gap-3 shrink-0">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-gray-800">Daftar Pelanggan</h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-0.5">Kelola data pelanggan dan kontak mereka.</p>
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
              className="block w-full pl-9 pr-3 py-2.5 border border-gray-200 rounded-xl leading-5 bg-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 text-xs sm:text-sm shadow-sm transition-all min-h-[44px]"
              placeholder="Cari pelanggan..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <button 
            type="button"
            onClick={handleAddNew}
            className="bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 whitespace-nowrap shadow-md shadow-blue-100 transition-all min-h-[44px]"
          >
            <span className="text-lg sm:text-xl">+</span> Tambah Pelanggan
          </button>
        </div>
      </div>

      {/* Stats Card */}
      <div className="mb-4 sm:mb-5 shrink-0">
        <div className="bg-white p-4 sm:p-6 rounded-2xl border border-gray-100 shadow-sm w-full sm:w-80 flex items-center gap-4 sm:gap-6">
           <div className="bg-blue-100 p-3 sm:p-4 rounded-2xl text-blue-600 shadow-inner shrink-0">
             <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 sm:h-8 sm:w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
             </svg>
           </div>
           <div>
             <div className="text-xs font-medium text-gray-400 uppercase tracking-wider">Total Pelanggan</div>
             <div className="text-2xl sm:text-4xl font-black text-gray-800 leading-none mt-1">{totalCustomers}</div>
           </div>
        </div>
      </div>

      {/* Category Filter Dropdown */}
      <div className="mb-4 sm:mb-5 flex items-center gap-3 bg-white p-3 rounded-2xl border border-gray-200 shadow-sm w-full sm:w-auto self-start shrink-0">
        <label htmlFor="customer-category-filter" className="text-xs font-bold text-gray-600 uppercase tracking-wider shrink-0 flex items-center gap-1.5 pl-1">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293L3.293 7.293A1 1 0 013 6.586V4z" />
          </svg>
          Kategori:
        </label>
        <div className="relative w-full sm:w-64">
          <select
            id="customer-category-filter"
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="block w-full pl-3.5 pr-10 py-2 border border-gray-200 rounded-xl leading-5 bg-gray-50 text-gray-800 font-bold text-xs sm:text-sm shadow-inner focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all cursor-pointer appearance-none uppercase tracking-wider min-h-[40px]"
          >
            {categories.map(cat => (
              <option key={cat} value={cat} className="font-semibold text-gray-800 uppercase">
                {cat === 'Semua' ? 'SEMUA KATEGORI' : cat}
              </option>
            ))}
          </select>
          <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-gray-400">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </div>
        </div>
      </div>

      {/* Table / Card Section */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm flex-1 min-h-0 sm:min-h-fit overflow-hidden flex flex-col">
        {/* Desktop Table View */}
        <div className="hidden sm:block overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-100">
            <thead className="bg-gray-50/80">
              <tr>
                <th className="px-6 py-4 text-left text-[10px] font-bold text-gray-400 uppercase tracking-widest">Nama Pelanggan</th>
                <th className="px-6 py-4 text-left text-[10px] font-bold text-gray-400 uppercase tracking-widest">Kategori</th>
                <th className="px-6 py-4 text-left text-[10px] font-bold text-gray-400 uppercase tracking-widest">Kontak / HP</th>
                <th className="px-6 py-4 text-left text-[10px] font-bold text-gray-400 uppercase tracking-widest">Email</th>
                <th className="px-6 py-4 text-right text-[10px] font-bold text-gray-400 uppercase tracking-widest">Aksi</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-100">
              {filteredCustomers.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-20 text-center">
                    <div className="flex flex-col items-center justify-center text-gray-300">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16 mb-4 opacity-10" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                      </svg>
                      <span className="text-sm font-medium">Pelanggan tidak ditemukan.</span>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredCustomers.map((customer) => (
                  <tr key={customer.id} className="hover:bg-blue-50/20 transition-all">
                    <td className="px-6 py-4">
                        <div className="flex items-center">
                            <div className="h-9 w-9 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-black text-xs mr-3 shadow-sm">
                                {customer.name.substring(0,2).toUpperCase()}
                            </div>
                            <div className="text-sm font-bold text-gray-800">{customer.name}</div>
                        </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="bg-gray-100 text-gray-600 font-bold px-2.5 py-1 rounded text-[10px] uppercase tracking-wider">
                        {customer.category || 'Umum'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600 font-medium">
                        <div className="flex items-center gap-2.5">
                            <span className="font-bold">{customer.phone}</span>
                            <a 
                                href={getWhatsAppUrl(customer.phone)} 
                                target="_blank" 
                                rel="noopener noreferrer"
                                className="text-green-600 bg-green-50 hover:bg-green-100 p-1.5 rounded-full transition-all border border-green-200"
                                title="Chat via WhatsApp"
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" fill="currentColor" viewBox="0 0 16 16">
                                    <path d="M13.601 2.326A7.854 7.854 0 0 0 7.994 0C3.627 0 .068 3.558.064 7.926c0 1.399.366 2.76 1.057 3.965L0 16l4.204-1.102a7.933 7.933 0 0 0 3.79.965h.004c4.368 0 7.926-3.558 7.93-7.93A7.898 7.898 0 0 0 13.6 2.326zM7.994 14.521a6.573 6.573 0 0 1-3.356-.92l-.24-.144-2.494.654.666-2.433-.156-.251a6.56 6.56 0 0 1-1.007-3.505c0-3.626 2.957-6.584 6.591-6.584a6.56 6.56 0 0 1 4.66 1.931 6.557 6.557 0 0 1 1.928 4.66c-.004 3.639-2.961 6.592-6.592 6.592zm3.615-4.934c-.197-.099-1.17-.578-1.353-.646-.182-.065-.315-.099-.445.099-.133.197-.513.646-.627.775-.114.133-.232.148-.43.05-.197-.1-.836-.308-1.592-.985-.59-.525-.985-1.175-1.103-1.372-.114-.198-.011-.304.088-.403.087-.088.197-.232.296-.346.1-.114.133-.198.198-.33.065-.134.034-.248-.015-.347-.05-.099-.445-1.076-.612-1.47-.16-.389-.323-.335-.445-.34-.114-.007-.247-.007-.38-.007a.729.729 0 0 0-.529.247c-.182.198-.691.677-.691 1.654 0 .977.71 1.916.81 2.049.098.133 1.394 2.132 3.383 2.992.47.205.84.326 1.129.418.475.152.904.129 1.246.08.38-.058 1.171-.48 1.338-.943.164-.464.164-.86.114-.943-.049-.084-.182-.133-.38-.232z"/>
                                </svg>
                            </a>
                        </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500 font-medium italic">{customer.email || '-'}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-right">
                      <div className="flex justify-end gap-2">
                        <button 
                            type="button"
                            onClick={() => setViewHistoryCustomer(customer)}
                            className="text-blue-600 hover:bg-blue-50 px-3 py-1.5 rounded-lg text-xs font-bold border border-blue-200 transition-all min-h-[36px]"
                        >
                            Riwayat
                        </button>
                        <button 
                            type="button"
                            onClick={() => handleEditClick(customer)}
                            className="text-indigo-600 hover:bg-indigo-50 px-3 py-1.5 rounded-lg text-xs font-bold border border-indigo-200 transition-all min-h-[36px]"
                        >
                            Edit
                        </button>
                        <button 
                            type="button"
                            onClick={() => onDeleteCustomer(customer.id)}
                            className="text-red-500 hover:bg-red-50 px-3 py-1.5 rounded-lg text-xs font-bold border border-red-200 transition-all min-h-[36px]"
                        >
                            Hapus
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
        <div className="sm:hidden flex-1 overflow-y-auto min-h-0 scrollbar-thin scroll-smooth divide-y divide-gray-100 pb-20">
          {filteredCustomers.length === 0 ? (
            <div className="p-8 text-center text-gray-400 text-xs italic">
              Pelanggan tidak ditemukan.
            </div>
          ) : (
            filteredCustomers.map((customer) => (
              <div key={customer.id} className="p-4 space-y-2.5 bg-white">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-black text-xs shrink-0">
                      {customer.name.substring(0,2).toUpperCase()}
                    </div>
                    <div>
                      <h3 className="font-bold text-gray-900 text-sm">{customer.name}</h3>
                      <span className="inline-block mt-0.5 bg-gray-100 text-gray-600 px-2 py-0.5 rounded text-[10px] uppercase font-semibold">
                        {customer.category || 'Umum'}
                      </span>
                    </div>
                  </div>
                  <a 
                    href={getWhatsAppUrl(customer.phone)} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="text-green-600 bg-green-50 p-2.5 rounded-xl border border-green-200 shrink-0 min-w-[44px] min-h-[44px] flex items-center justify-center"
                    title="Chat WA"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="currentColor" viewBox="0 0 16 16">
                        <path d="M13.601 2.326A7.854 7.854 0 0 0 7.994 0C3.627 0 .068 3.558.064 7.926c0 1.399.366 2.76 1.057 3.965L0 16l4.204-1.102a7.933 7.933 0 0 0 3.79.965h.004c4.368 0 7.926-3.558 7.93-7.93A7.898 7.898 0 0 0 13.6 2.326zM7.994 14.521a6.573 6.573 0 0 1-3.356-.92l-.24-.144-2.494.654.666-2.433-.156-.251a6.56 6.56 0 0 1-1.007-3.505c0-3.626 2.957-6.584 6.591-6.584a6.56 6.56 0 0 1 4.66 1.931 6.557 6.557 0 0 1 1.928 4.66c-.004 3.639-2.961 6.592-6.592 6.592zm3.615-4.934c-.197-.099-1.17-.578-1.353-.646-.182-.065-.315-.099-.445.099-.133.197-.513.646-.627.775-.114.133-.232.148-.43.05-.197-.1-.836-.308-1.592-.985-.59-.525-.985-1.175-1.103-1.372-.114-.198-.011-.304.088-.403.087-.088.197-.232.296-.346.1-.114.133-.198.198-.33.065-.134.034-.248-.015-.347-.05-.099-.445-1.076-.612-1.47-.16-.389-.323-.335-.445-.34-.114-.007-.247-.007-.38-.007a.729.729 0 0 0-.529.247c-.182.198-.691.677-.691 1.654 0 .977.71 1.916.81 2.049.098.133 1.394 2.132 3.383 2.992.47.205.84.326 1.129.418.475.152.904.129 1.246.08.38-.058 1.171-.48 1.338-.943.164-.464.164-.86.114-.943-.049-.084-.182-.133-.38-.232z"/>
                    </svg>
                  </a>
                </div>

                <div className="text-xs text-gray-500 space-y-1 bg-gray-50 p-2.5 rounded-xl">
                  <div><span className="font-semibold text-gray-700">No HP:</span> {customer.phone}</div>
                  {customer.email && <div><span className="font-semibold text-gray-700">Email:</span> {customer.email}</div>}
                </div>

                <div className="flex justify-end gap-2 pt-1 border-t border-gray-50">
                  <button 
                      type="button"
                      onClick={() => setViewHistoryCustomer(customer)}
                      className="text-blue-600 border border-blue-200 px-3 py-1.5 rounded-xl text-xs font-bold hover:bg-blue-50 min-h-[38px] flex items-center"
                  >
                      Riwayat
                  </button>
                  <button 
                      type="button"
                      onClick={() => handleEditClick(customer)}
                      className="text-indigo-600 border border-indigo-200 px-3 py-1.5 rounded-xl text-xs font-bold hover:bg-indigo-50 min-h-[38px] flex items-center"
                  >
                      Edit
                  </button>
                  <button 
                      type="button"
                      onClick={() => onDeleteCustomer(customer.id)}
                      className="text-red-500 border border-red-200 px-3 py-1.5 rounded-xl text-xs font-bold hover:bg-red-50 min-h-[38px] flex items-center"
                  >
                      Hapus
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

       {/* Add/Edit Customer Modal */}
       {isModalOpen && (
        <div className="fixed inset-0 z-[100] overflow-y-auto bg-gray-900/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
            <div className="bg-white w-full h-full sm:h-auto sm:max-h-[90vh] sm:max-w-xl sm:rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-fadeIn">
              <form onSubmit={handleSubmit} className="flex flex-col h-full sm:h-auto">
                <div className="bg-white px-5 sm:px-8 py-4 border-b border-gray-100 flex justify-between items-center shrink-0">
                  <div className="flex items-center gap-3">
                    <div className="bg-blue-600 p-2.5 rounded-xl text-white shadow-md shadow-blue-200">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 sm:h-6 sm:w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                      </svg>
                    </div>
                    <div>
                      <h3 className="text-base sm:text-xl font-black text-gray-900">
                        {editingCustomer ? 'Edit Data Pelanggan' : 'Tambah Pelanggan Baru'}
                      </h3>
                      <p className="text-xs sm:text-sm text-gray-500">Kelola informasi kontak pelanggan Anda.</p>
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

                <div className="p-5 sm:p-8 overflow-y-auto flex-1 space-y-4 sm:space-y-6">
                    <div>
                      <label className="block text-[10px] sm:text-xs font-bold text-gray-400 uppercase mb-1 tracking-widest">Nama Lengkap</label>
                      <input 
                        required 
                        type="text" 
                        value={newName} 
                        onChange={e=>setNewName(e.target.value)} 
                        placeholder="Contoh: Budi Santoso" 
                        className="mt-1 block w-full border border-gray-200 bg-gray-50 rounded-xl py-3 px-4 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all font-bold text-sm min-h-[44px]" 
                      />
                    </div>
                    
                    <div>
                        <label className="block text-[10px] sm:text-xs font-bold text-gray-400 uppercase mb-1 tracking-widest">Nomor HP / WA</label>
                        <input 
                            required 
                            type="text" 
                            value={newPhone} 
                            onChange={e=>setNewPhone(e.target.value)} 
                            placeholder="Contoh: 0812345678" 
                            className="mt-1 block w-full border border-gray-200 bg-gray-50 rounded-xl py-3 px-4 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all font-bold text-sm min-h-[44px]" 
                        />
                    </div>

                    <div>
                        <label className="block text-[10px] sm:text-xs font-bold text-gray-400 uppercase mb-1 tracking-widest">Email (Opsional)</label>
                        <input 
                            type="email" 
                            value={newEmail} 
                            onChange={e=>setNewEmail(e.target.value)} 
                            placeholder="nama@email.com" 
                            className="mt-1 block w-full border border-gray-200 bg-gray-50 rounded-xl py-3 px-4 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all font-bold text-sm min-h-[44px]" 
                        />
                    </div>

                    <div>
                        <label className="block text-[10px] sm:text-xs font-bold text-gray-400 uppercase mb-1 tracking-widest">Kategori Pelanggan</label>
                        <div className="relative">
                          <select 
                              value={newCategory} 
                              onChange={e=>setNewCategory(e.target.value)} 
                              className="mt-1 block w-full border-2 border-blue-200 bg-blue-50/10 rounded-xl py-3 px-4 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all font-bold text-sm appearance-none min-h-[44px]"
                          >
                              {categories.filter(c => c !== 'Semua').map(cat => (
                                <option key={cat} value={cat}>{cat}</option>
                              ))}
                              <option value="Lainnya">Lainnya (Ketik Manual)</option>
                          </select>
                          <div className="absolute right-4 top-4 pointer-events-none text-blue-400">
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                </svg>
                          </div>
                        </div>
                    </div>

                    {newCategory === 'Lainnya' && (
                        <div className="animate-fadeIn">
                          <label className="block text-[10px] sm:text-xs font-bold text-gray-400 uppercase mb-1 tracking-widest">Ketik Kategori Baru</label>
                          <input 
                            type="text" 
                            onChange={e => setNewCategory(e.target.value)}
                            placeholder="Cth: Instansi"
                            className="mt-1 block w-full border border-orange-200 bg-orange-50/30 rounded-xl py-3 px-4 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:bg-white transition-all font-bold text-sm min-h-[44px]"
                          />
                        </div>
                    )}
                </div>
                
                <div className="bg-gray-50/80 px-5 sm:px-8 py-4 border-t border-gray-100 flex flex-col sm:flex-row-reverse gap-3 shrink-0">
                  <button 
                    type="submit" 
                    className="w-full inline-flex justify-center items-center gap-2 rounded-xl shadow-lg shadow-blue-200 px-6 py-3.5 bg-blue-600 text-sm font-bold text-white hover:bg-blue-700 transition-all active:scale-95 min-h-[44px]"
                  >
                    {editingCustomer ? 'Simpan Perubahan' : 'Simpan Pelanggan'}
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

      {/* History List Modal */}
      {viewHistoryCustomer && (
        <div className="fixed inset-0 z-[60] overflow-y-auto bg-gray-900/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
            <div className="bg-white w-full h-full sm:h-auto sm:max-h-[90vh] sm:max-w-2xl sm:rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-fadeIn">
               <div className="bg-white px-5 sm:px-8 py-4 border-b border-gray-100 flex justify-between items-center shrink-0">
                    <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-black text-xs shrink-0">
                            {viewHistoryCustomer.name.substring(0,2).toUpperCase()}
                        </div>
                        <div>
                            <h3 className="text-base sm:text-xl font-black text-gray-900">
                                Riwayat Transaksi
                            </h3>
                            <p className="text-xs text-gray-500 font-medium">{viewHistoryCustomer.name} • {viewHistoryCustomer.phone}</p>
                        </div>
                    </div>
                    <button 
                      type="button" 
                      onClick={() => setViewHistoryCustomer(null)} 
                      className="p-2 text-gray-400 hover:text-gray-600 rounded-full min-w-[44px] min-h-[44px] flex items-center justify-center"
                    >
                        &times;
                    </button>
                 </div>
                 
                 <div className="p-4 sm:p-6 overflow-y-auto flex-1">
                    <div className="overflow-hidden border border-gray-100 rounded-xl bg-gray-50/30">
                        <table className="min-w-full divide-y divide-gray-100">
                            <thead className="bg-gray-50/80">
                                <tr>
                                    <th className="px-3 py-3 text-left text-[10px] font-bold text-gray-400 uppercase tracking-widest">TANGGAL</th>
                                    <th className="px-3 py-3 text-left text-[10px] font-bold text-gray-400 uppercase tracking-widest">LAYANAN</th>
                                    <th className="px-3 py-3 text-right text-[10px] font-bold text-gray-400 uppercase tracking-widest">TOTAL</th>
                                    <th className="px-3 py-3 text-right text-[10px] font-bold text-gray-400 uppercase tracking-widest"></th>
                                </tr>
                            </thead>
                            <tbody className="bg-white divide-y divide-gray-50">
                                {historySales.length === 0 ? (
                                    <tr>
                                        <td colSpan={4} className="px-4 py-12 text-center text-xs text-gray-400 italic font-medium">
                                            Belum ada riwayat transaksi ditemukan.
                                        </td>
                                    </tr>
                                ) : (
                                    historySales.map(sale => (
                                        <tr key={sale.id} className="hover:bg-blue-50/30 transition-colors">
                                            <td className="px-3 py-3 text-xs font-bold text-gray-800">
                                                {sale.createdAt?.toDate ? sale.createdAt.toDate().toLocaleDateString('id-ID', {day: '2-digit', month: 'short', year: 'numeric'}) : 'Baru'}
                                            </td>
                                            <td className="px-3 py-3 text-xs font-medium text-gray-600">
                                                <div>
                                                    {sale.items.length > 0 ? sale.items[0].name : 'Item'} 
                                                    {sale.items.length > 1 && <span className="text-blue-500 text-[10px] font-bold"> +{sale.items.length - 1} lagi</span>}
                                                </div>
                                                {sale.note && (
                                                    <div className="text-[10px] text-amber-700 bg-amber-50 rounded px-1.5 py-0.5 mt-0.5 inline-block max-w-[180px] truncate border border-amber-200" title={`Catatan: ${sale.note}`}>
                                                        📝 {sale.note}
                                                    </div>
                                                )}
                                            </td>
                                            <td className="px-3 py-3 text-xs font-black text-gray-900 text-right">
                                                {formatRupiah(sale.total)}
                                            </td>
                                            <td className="px-3 py-3 text-right">
                                                <button
                                                    type="button"
                                                    onClick={() => setViewReceiptSale(sale)}
                                                    className="text-blue-600 hover:bg-blue-50 px-2.5 py-1.5 rounded-lg transition-all text-[10px] font-bold border border-blue-200 uppercase tracking-widest min-h-[36px]"
                                                >
                                                    Nota
                                                </button>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                            {historySales.length > 0 && (
                                 <tfoot className="bg-blue-50/50">
                                    <tr>
                                        <td colSpan={2} className="px-3 py-3 text-[10px] font-black text-gray-400 text-right uppercase tracking-widest">Total Belanja</td>
                                        <td className="px-3 py-3 text-sm font-black text-blue-700 text-right">{formatRupiah(totalSpend)}</td>
                                        <td></td>
                                    </tr>
                                </tfoot>
                            )}
                        </table>
                     </div>
                 </div>
                 <div className="bg-gray-50 px-5 sm:px-8 py-4 border-t border-gray-100 shrink-0">
                    <button type="button" onClick={() => setViewHistoryCustomer(null)} className="w-full py-3 rounded-xl border border-gray-200 bg-white text-sm font-bold text-gray-600 hover:bg-gray-100 transition-all min-h-[44px]">
                      Tutup
                    </button>
                  </div>
            </div>
        </div>
      )}

      {/* Receipt Preview Modal */}
      {viewReceiptSale && (
        <div className="fixed inset-0 z-[70] overflow-y-auto bg-gray-900/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
            <div className="bg-white w-full h-full sm:h-auto sm:max-h-[90vh] sm:max-w-sm sm:rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-fadeIn">
                 <div className="bg-white px-5 py-4 border-b border-gray-100 flex justify-between items-center shrink-0">
                    <h3 className="text-base font-black text-gray-900">Nota Transaksi</h3>
                    <button 
                      type="button" 
                      onClick={() => setViewReceiptSale(null)} 
                      className="p-2 text-gray-400 hover:text-gray-600 rounded-full min-w-[44px] min-h-[44px] flex items-center justify-center"
                    >
                        &times;
                    </button>
                 </div>
                 <div className="p-4 bg-gray-50 flex-1 overflow-y-auto flex justify-center items-start">
                     <div className="receipt-preview bg-white shadow-sm p-4 border border-gray-200 rounded-xl text-gray-900" style={{width: '100%', maxWidth: '340px'}}>
                          <style dangerouslySetInnerHTML={{__html: getReceiptStyles(storeConfig).replace(/body/g, '.receipt-preview')}} />
                          <div dangerouslySetInnerHTML={{__html: getReceiptContent(viewReceiptSale, storeConfig)}} />
                     </div>
                 </div>
                 <div className="bg-gray-50 px-5 py-4 border-t border-gray-100 flex flex-col gap-2 shrink-0">
                     <div className="grid grid-cols-2 gap-2">
                         <button 
                             type="button" 
                             onClick={() => onPrintSale(viewReceiptSale)} 
                             className="flex-1 inline-flex justify-center items-center gap-1.5 rounded-xl shadow-xs px-4 py-2.5 bg-blue-600 text-xs font-bold text-white hover:bg-blue-700 transition-all active:scale-95 min-h-[42px] cursor-pointer"
                         >
                             <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                             </svg>
                             Cetak Nota
                         </button>
                         <button 
                             type="button" 
                             onClick={() => setIsBluetoothModalOpen(true)} 
                             className="flex-1 inline-flex justify-center items-center gap-1.5 rounded-xl shadow-xs px-4 py-2.5 bg-indigo-600 text-xs font-bold text-white hover:bg-indigo-700 transition-all active:scale-95 min-h-[42px] cursor-pointer"
                         >
                             <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m0-16l6 5-6 4 6 4-6 5" />
                             </svg>
                             Cetak Bluetooth
                         </button>
                     </div>
                     <button 
                         type="button" 
                         onClick={() => setViewReceiptSale(null)} 
                         className="w-full inline-flex justify-center rounded-xl border border-gray-200 px-4 py-2 bg-white text-xs font-bold text-gray-500 hover:bg-gray-100 transition-all min-h-[38px] cursor-pointer"
                     >
                         Tutup
                     </button>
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

export default CustomerManagement;
