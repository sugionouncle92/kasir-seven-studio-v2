import React, { useEffect, useState, useCallback } from "react";
import { 
  subscribeToSales, 
  saveSaleToFirestore,
  subscribeToProducts,
  saveProductToFirestore,
  deleteProductFromFirestore,
  subscribeToInventory,
  saveInventoryToFirestore,
  deleteInventoryFromFirestore,
  subscribeToCustomers,
  saveCustomerToFirestore,
  deleteCustomerFromFirestore,
  subscribeToStoreConfig,
  saveStoreConfigToFirestore,
  subscribeToQuickTemplates,
  saveQuickTemplateToFirestore,
  deleteQuickTemplateFromFirestore,
  subscribeToWAHistory,
  saveWAHistoryToFirestore,
  clearWAHistory,
  subscribeToCategoryReceiptCodes,
  saveCategoryReceiptCodeToFirestore,
  deleteCategoryReceiptCodeFromFirestore,
  issueReceiptNumberForSale
} from "./services/firebaseService";
import { printReceipt, downloadReceiptAsJpg } from "./utils/printer";
import { Sale, Product, InventoryItem, Customer, StoreConfig, QuickTransactionTemplate, WhatsAppHistory, CategoryReceiptCode } from "./types";
import { DEFAULT_CATALOG, DEFAULT_INVENTORY, DEFAULT_CUSTOMERS, STORE_INFO } from "./constants";
import Sidebar from "./components/Sidebar";
import Dashboard from "./components/Dashboard";
import ManualPOS from "./components/ManualPOS";
import TransactionHistory from "./components/TransactionHistory";
import ProductManagement from "./components/ProductManagement";
import InventoryManagement from "./components/InventoryManagement";
import CustomerManagement from "./components/CustomerManagement";
import SettingsManagement from "./components/SettingsManagement";
import QuickLinkWA from "./components/QuickLinkWA";
import BottomNav from "./components/BottomNav";

export default function App() {
  // Navigation State
  const [currentView, setCurrentView] = useState<'dashboard' | 'pos' | 'history' | 'products' | 'inventory' | 'customers' | 'settings' | 'quicklink' | 'quicklink_wa'>('dashboard');

  // Data State
  const [sales, setSales] = useState<Sale[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [quickTemplates, setQuickTemplates] = useState<QuickTransactionTemplate[]>([]);
  const [waHistory, setWaHistory] = useState<WhatsAppHistory[]>([]);
  const [storeConfig, setStoreConfig] = useState<StoreConfig>(STORE_INFO);
  const [categoryCodes, setCategoryCodes] = useState<CategoryReceiptCode[]>([]);
  const [waTargetPhone, setWaTargetPhone] = useState<string>('');
  
  // System State
  const [isProcessing, setIsProcessing] = useState(false);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [isFromCache, setIsFromCache] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  
  // Initial Loading States (to prevent empty flash)
  const [loadingStatus, setLoadingStatus] = useState({
    products: true,
    inventory: true,
    customers: true,
    config: true,
    sales: true,
    templates: true,
    waHistory: true
  });

  const isSystemReady = !Object.values(loadingStatus).some(status => status);

  // Monitor Network
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // --- Realtime Subscriptions ---

  // Sales
  useEffect(() => {
    const unsubscribe = subscribeToSales(
      (newSales, fromCache) => {
        setSales(newSales);
        setIsFromCache(fromCache);
        setHasError(false);
        setLoadingStatus(prev => ({ ...prev, sales: false }));
      },
      (error) => {
        console.error("Sales sync error:", error);
        setHasError(true);
        setLoadingStatus(prev => ({ ...prev, sales: false }));
      },
      50
    );
    return () => unsubscribe();
  }, []);

  // Products
  useEffect(() => {
    const unsubscribe = subscribeToProducts((data) => {
      if (data.length === 0 && !localStorage.getItem('seed_products_v1')) {
         DEFAULT_CATALOG.forEach(p => saveProductToFirestore(p));
         localStorage.setItem('seed_products_v1', 'true');
      } else {
        setProducts(data);
      }
      setLoadingStatus(prev => ({ ...prev, products: false }));
    });
    return () => unsubscribe();
  }, []);

  // Inventory
  useEffect(() => {
    const unsubscribe = subscribeToInventory((data) => {
      if (data.length === 0 && !localStorage.getItem('seed_inventory_v1')) {
        DEFAULT_INVENTORY.forEach(i => saveInventoryToFirestore(i));
        localStorage.setItem('seed_inventory_v1', 'true');
      } else {
        setInventory(data);
      }
      setLoadingStatus(prev => ({ ...prev, inventory: false }));
    });
    return () => unsubscribe();
  }, []);

  // Customers
  useEffect(() => {
    const unsubscribe = subscribeToCustomers((data) => {
      if (data.length === 0 && !localStorage.getItem('seed_customers_v1')) {
        DEFAULT_CUSTOMERS.forEach(c => saveCustomerToFirestore(c));
        localStorage.setItem('seed_customers_v1', 'true');
      } else {
        setCustomers(data);
      }
      setLoadingStatus(prev => ({ ...prev, customers: false }));
    });
    return () => unsubscribe();
  }, []);

  // Quick Templates
  useEffect(() => {
    const unsubscribe = subscribeToQuickTemplates((data) => {
      setQuickTemplates(data);
      setLoadingStatus(prev => ({ ...prev, templates: false }));
    });
    return () => unsubscribe();
  }, []);

  // WA History
  useEffect(() => {
    const unsubscribe = subscribeToWAHistory((data) => {
      setWaHistory(data);
      setLoadingStatus(prev => ({ ...prev, waHistory: false }));
    });
    return () => unsubscribe();
  }, []);

  // Config
  useEffect(() => {
    const unsubscribe = subscribeToStoreConfig((data) => {
      if (data) {
        setStoreConfig(data);
      } else {
        saveStoreConfigToFirestore(STORE_INFO);
      }
      setLoadingStatus(prev => ({ ...prev, config: false }));
    });
    return () => unsubscribe();
  }, []);

  // Category Receipt Codes Subscription
  useEffect(() => {
    const unsubscribe = subscribeToCategoryReceiptCodes((data) => {
      setCategoryCodes(data);
    });
    return () => unsubscribe();
  }, []);

  const categoryCodesMap = React.useMemo(() => {
    const map: Record<string, string> = {};
    categoryCodes.forEach(c => {
      map[c.categoryName] = c.code;
    });
    return map;
  }, [categoryCodes]);

  // --- Handlers ---

  const handleSaveSale = async (saleData: Omit<Sale, 'id' | 'createdAt'>): Promise<Sale | null> => {
    setIsProcessing(true);
    try {
      let receiptNumber = saleData.receiptNumber;
      if (!receiptNumber) {
        const tempSale: Sale = {
          ...saleData,
          id: '',
          createdAt: new Date(),
        };
        receiptNumber = await issueReceiptNumberForSale(tempSale, categoryCodes);
      }

      const savedSale = await saveSaleToFirestore({ ...saleData, receiptNumber });
      return savedSale;
    } catch (error) {
      console.error("Error saving sale:", error);
      alert("Gagal menyimpan transaksi. Cek koneksi internet.");
      return null;
    } finally {
      setIsProcessing(false);
    }
  };

  const handleQuickSale = async (data: { customerName: string; customerPhone?: string; items: any[]; note?: string }): Promise<Sale | null> => {
    const subtotal = data.items.reduce((acc: number, item: any) => {
        // Updated formula: Price * Qty * People
        const qty = item.qty || 1;
        const people = item.people || 1;
        return acc + (item.price * qty * people);
    }, 0);

    const discountTotal = data.items.reduce((acc: number, item: any) => acc + item.discount, 0);
    const total = subtotal - discountTotal;
    
    const saleData: Omit<Sale, 'id' | 'createdAt'> = {
        customerName: data.customerName,
        customerPhone: data.customerPhone || '',
        items: data.items.map((item: any) => ({
            id: item.productId || item.id,
            name: item.name,
            price: item.price,
            category: item.category || 'Quick',
            qty: item.qty,
            people: item.people || 1, // Capture people count
            discount: item.discount,
            type: item.type,
            description: item.description
        })),
        subtotal: subtotal,
        discountTotal: discountTotal,
        total: total,
        paymentMethod: 'Cash',
        amountPaid: total, // Assume paid in full for quick transactions
        status: 'Lunas',
        note: (data.note || '').trim() || undefined
    };
    const savedSale = await handleSaveSale(saleData);
    return savedSale;
  };

  const handlePrintReceipt = async (sale: Sale) => {
    try {
      const receiptNum = await issueReceiptNumberForSale(sale, categoryCodes);
      const updatedSale = { ...sale, receiptNumber: receiptNum };
      printReceipt(updatedSale, storeConfig);
    } catch (error) {
      console.error("Error generating atomic receipt number:", error);
      printReceipt(sale, storeConfig);
    }
  };
  
  const handleDownloadJpg = async (sale: Sale, elementId = 'receipt-thermal-preview') => {
    try {
      const receiptNum = await issueReceiptNumberForSale(sale, categoryCodes);
      const updatedSale = { ...sale, receiptNumber: receiptNum };
      return await downloadReceiptAsJpg(updatedSale, storeConfig, elementId);
    } catch (error) {
      console.error("Error generating atomic receipt number:", error);
      return await downloadReceiptAsJpg(sale, storeConfig, elementId);
    }
  };

  const handleAddProduct = (newProduct: Product) => saveProductToFirestore(newProduct);

  const handleUpdateProduct = async (product: Product) => {
    setIsProcessing(true);
    try {
        await saveProductToFirestore(product);
    } catch (error) {
        console.error("Error updating product:", error);
        alert("Gagal memperbarui produk.");
    } finally {
        setIsProcessing(false);
    }
  };
  
  const handleDeleteProduct = async (id: string) => {
     if(window.confirm('Hapus produk ini?')) {
        setIsProcessing(true);
        try {
            await deleteProductFromFirestore(id);
        } catch (error) {
            console.error("Failed to delete product:", error);
            alert("Gagal menghapus produk. Silakan coba lagi.");
        } finally {
            setIsProcessing(false);
        }
     }
  };

  const handleAddInventoryItem = (newItem: InventoryItem) => saveInventoryToFirestore(newItem);
  const handleUpdateInventoryItem = (item: InventoryItem) => saveInventoryToFirestore(item);
  const handleDeleteInventoryItem = (id: string) => {
    if(window.confirm('Hapus item inventaris ini?')) deleteInventoryFromFirestore(id);
  };

  const handleAddCustomer = (newCustomer: Customer) => saveCustomerToFirestore(newCustomer);
  const handleDeleteCustomer = (id: string) => {
    if(window.confirm('Hapus pelanggan ini?')) deleteCustomerFromFirestore(id);
  };

  const handleUpdateSettings = async (newConfig: StoreConfig) => {
    setIsProcessing(true);
    try {
      await saveStoreConfigToFirestore(newConfig);
    } catch (error) {
      console.error("Error saving config:", error);
      alert("Gagal menyimpan pengaturan.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSaveTemplate = async (template: QuickTransactionTemplate) => {
    setIsProcessing(true);
    try {
        await saveQuickTemplateToFirestore(template);
    } catch (error) {
        console.error("Error saving template:", error);
        alert("Gagal menyimpan template.");
    } finally {
        setIsProcessing(false);
    }
  };

  const handleDeleteTemplate = async (id: string) => {
    setIsProcessing(true);
    try {
      await deleteQuickTemplateFromFirestore(id);
    } catch (error) {
      console.error("Error deleting template:", error);
      alert("Gagal menghapus template. Cek koneksi internet.");
    } finally {
      setIsProcessing(false);
    }
  };
  
  const handleSaveWAHistory = async (item: Omit<WhatsAppHistory, 'id' | 'timestamp'>) => {
      await saveWAHistoryToFirestore(item);
  };
  
  const handleClearWAHistory = async () => {
      if(window.confirm("Bersihkan semua riwayat chat?")) {
          await clearWAHistory();
      }
  };

  const handleOpenQuickLinkWA = (phone?: string) => {
    if (phone) {
      setWaTargetPhone(phone);
    } else {
      setWaTargetPhone('');
    }
    setCurrentView('quicklink_wa');
  };

  // Status Visuals
  let statusColor = 'bg-yellow-500/10 border-yellow-400/50 text-yellow-700';
  let statusDot = 'bg-yellow-400';
  let statusText = 'Menghubungkan...';

  if (!isOnline || hasError) {
    statusColor = 'bg-red-500/10 border-red-400/50 text-red-700';
    statusDot = 'bg-red-500';
    statusText = 'Offline (Lokal)';
  } else if (!isSystemReady) {
    statusColor = 'bg-blue-500/10 border-blue-400/50 text-blue-700';
    statusDot = 'bg-blue-400 animate-pulse';
    statusText = 'Memuat Data...';
  } else if (isFromCache) {
    statusColor = 'bg-orange-500/10 border-orange-400/50 text-orange-700'; 
    statusDot = 'bg-orange-400';
    statusText = 'Sinkronisasi...'; 
  } else {
    statusColor = 'bg-green-500/10 border-green-400/50 text-green-700';
    statusDot = 'bg-green-500';
    statusText = 'Online & Sinkron';
  }

  // Loading Screen
  if (!isSystemReady && isOnline) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mb-4"></div>
        <h2 className="text-xl font-semibold text-gray-700">Memuat Data Studio...</h2>
        <p className="text-gray-500 text-sm mt-2">Menyinkronkan dengan database cloud.</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100 font-sans flex text-gray-800 relative overflow-hidden">
      
      {/* Sidebar (Desktop) */}
      <div className="hidden lg:flex w-64 border-r border-gray-200 h-screen sticky top-0 flex-col bg-white shrink-0">
        <Sidebar currentView={currentView} onChangeView={(view) => {
          setCurrentView(view);
          setSidebarOpen(false);
        }} />
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col h-screen overflow-hidden min-w-0">
        
        {/* Top Header */}
        <header className="bg-white border-b border-gray-200 h-16 flex items-center justify-between px-3 sm:px-6 sticky top-0 z-20 shadow-xs shrink-0">
            <div className="flex items-center gap-2 sm:gap-3">
                <div className="flex items-center gap-2">
                  <div className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0 lg:hidden p-0.5 bg-slate-50 border border-slate-100 overflow-hidden">
                    <img 
                      src="./logo.png" 
                      alt="SEVEN STUDIO" 
                      onError={(e) => {
                        const target = e.currentTarget;
                        target.style.display = 'none';
                        if (target.parentElement) {
                          target.parentElement.innerHTML = '<span class="text-[11px] font-extrabold text-blue-600 tracking-tight select-none">7S</span>';
                        }
                      }}
                      className="w-full h-full max-w-full max-h-full object-contain select-none" 
                    />
                  </div>
                  <span className="font-bold text-base sm:text-lg text-gray-900 tracking-tight">SEVEN STUDIO</span>
                </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-4">
                 <div className={`flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-full text-[11px] sm:text-xs font-semibold border transition-all duration-300 ${statusColor}`}>
                    <div className={`w-2 h-2 rounded-full ${statusDot}`}></div>
                    <span>{statusText}</span>
                </div>

                <div className="hidden sm:block text-xs sm:text-sm bg-gray-50 px-3 py-1.5 rounded-xl border border-gray-200 text-gray-600 font-medium">
                  {new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'short' })}
                </div>
            </div>
        </header>

        {/* Mobile Sidebar Drawer Overlay */}
        {sidebarOpen && (
            <div className="fixed inset-0 z-50 lg:hidden">
                <div 
                  className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity" 
                  onClick={() => setSidebarOpen(false)}
                ></div>
                <div className="fixed inset-y-0 left-0 w-80 max-w-[85vw] bg-white z-50 shadow-2xl overflow-y-auto transform transition-transform duration-300 ease-out">
                    <Sidebar 
                      currentView={currentView} 
                      onChangeView={(view) => {
                        setCurrentView(view);
                        setSidebarOpen(false);
                      }} 
                      onCloseMobile={() => setSidebarOpen(false)}
                    />
                </div>
            </div>
        )}

        {/* Content View Container */}
        <div className="flex-1 overflow-auto bg-gray-50/50 flex flex-col">
            {currentView === 'dashboard' && (
                <Dashboard 
                    sales={sales} 
                    products={products}
                    customers={customers}
                    quickTemplates={quickTemplates}
                    storeConfig={storeConfig}
                    categoryCodes={categoryCodes}
                    onNavigateToPos={() => setCurrentView('pos')} 
                    onQuickSale={handleQuickSale}
                    onSaveTemplate={handleSaveTemplate}
                    onDeleteTemplate={handleDeleteTemplate}
                    onAddCustomer={handleAddCustomer}
                    onSaveCategoryCode={saveCategoryReceiptCodeToFirestore}
                    onDeleteCategoryCode={deleteCategoryReceiptCodeFromFirestore}
                    onAddProduct={handleAddProduct}
                    onUpdateProduct={handleUpdateProduct}
                    onDeleteProduct={handleDeleteProduct}
                    onPrintReceipt={handlePrintReceipt}
                    onDownloadJpg={handleDownloadJpg}
                    onOpenWA={handleOpenQuickLinkWA}
                    isProcessing={isProcessing}
                />
            )}

            {currentView === 'pos' && (
                <ManualPOS 
                  products={products}
                  customers={customers}
                  storeConfig={storeConfig}
                  quickTemplates={quickTemplates}
                  onDeleteTemplate={handleDeleteTemplate}
                  onAddCustomer={handleAddCustomer}
                  onAddProduct={handleAddProduct}
                  onSaveSale={handleSaveSale} 
                  onPrintReceipt={handlePrintReceipt}
                  onDownloadJpg={handleDownloadJpg}
                  isProcessing={isProcessing} 
                />
            )}

            {currentView === 'history' && (
                <TransactionHistory 
                  sales={sales} 
                  customers={customers}
                  storeConfig={storeConfig}
                  onPrint={handlePrintReceipt} 
                  onDownloadJpg={handleDownloadJpg}
                  onOpenWA={handleOpenQuickLinkWA}
                />
            )}

            {currentView === 'products' && (
                <ProductManagement 
                  products={products}
                  onAddProduct={handleAddProduct}
                  onUpdateProduct={handleUpdateProduct}
                  onDeleteProduct={handleDeleteProduct}
                  categoryCodes={categoryCodes}
                  onSaveCategoryCode={saveCategoryReceiptCodeToFirestore}
                  onDeleteCategoryCode={deleteCategoryReceiptCodeFromFirestore}
                  quickTemplates={quickTemplates}
                />
            )}

             {currentView === 'inventory' && (
                <InventoryManagement 
                  items={inventory}
                  onAddItem={handleAddInventoryItem}
                  onUpdateItem={handleUpdateInventoryItem}
                  onDeleteItem={handleDeleteInventoryItem}
                />
            )}

            {currentView === 'customers' && (
                <CustomerManagement 
                  customers={customers}
                  sales={sales}
                  storeConfig={storeConfig}
                  onAddCustomer={handleAddCustomer}
                  onDeleteCustomer={handleDeleteCustomer}
                  onPrintSale={handlePrintReceipt}
                />
            )}

            {(currentView === 'quicklink' || currentView === 'quicklink_wa') && (
                <QuickLinkWA 
                    history={waHistory}
                    customers={customers}
                    initialPhone={waTargetPhone}
                    onSaveHistory={handleSaveWAHistory}
                    onClearHistory={handleClearWAHistory}
                />
            )}

            {currentView === 'settings' && (
                <SettingsManagement 
                  config={storeConfig}
                  categoryCodes={categoryCodes}
                  onSave={handleUpdateSettings}
                  onSaveCategoryCode={saveCategoryReceiptCodeToFirestore}
                  onDeleteCategoryCode={deleteCategoryReceiptCodeFromFirestore}
                  isProcessing={isProcessing}
                />
            )}
        </div>

        {/* Bottom Navigation Bar for Mobile */}
        <BottomNav 
          currentView={currentView} 
          onChangeView={(view) => setCurrentView(view)}
          onOpenMore={() => setSidebarOpen(true)}
        />
      </div>
    </div>
  );
}