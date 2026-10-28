import * as firebaseApp from 'firebase/app';
import { 
  getFirestore, 
  collection, 
  addDoc, 
  query, 
  orderBy, 
  limit, 
  onSnapshot,
  serverTimestamp,
  DocumentData,
  QuerySnapshot,
  FirestoreError,
  enableIndexedDbPersistence,
  doc,
  setDoc,
  deleteDoc,
  updateDoc,
  getDocs,
  writeBatch,
  runTransaction
} from 'firebase/firestore';
import { FIREBASE_CONFIG } from '../constants';
import { Sale, Product, InventoryItem, Customer, StoreConfig, QuickTransactionTemplate, WhatsAppHistory, CategoryReceiptCode } from '../types';

// Initialize Firebase
const app = firebaseApp.initializeApp(FIREBASE_CONFIG);
const db = getFirestore(app);

// Enable Offline Persistence with error handling
if (typeof window !== 'undefined') {
    try {
        enableIndexedDbPersistence(db).catch((err) => {
            if (err.code == 'failed-precondition') {
                console.warn('Firebase Persistence: Multiple tabs open.');
            } else if (err.code == 'unimplemented') {
                console.warn('Firebase Persistence: Browser not supported.');
            } else {
                console.warn('Firebase Persistence disabled:', err);
            }
        });
    } catch (err) {
        console.warn('Firebase Persistence init error:', err);
    }
}

const SALES_COLLECTION = 'sales';
const PRODUCTS_COLLECTION = 'products';
const INVENTORY_COLLECTION = 'inventory';
const CUSTOMERS_COLLECTION = 'customers';
const CONFIG_COLLECTION = 'config';
const QUICK_TEMPLATES_COLLECTION = 'quick_templates';
const WA_HISTORY_COLLECTION = 'wa_history';
const STORE_CONFIG_DOC_ID = 'store_settings';

// --- Sales Operations ---

export const subscribeToSales = (
  onData: (sales: Sale[], fromCache: boolean) => void,
  onError?: (error: FirestoreError) => void,
  limitCount: number = 50
) => {
  const q = query(
    collection(db, SALES_COLLECTION),
    orderBy('createdAt', 'desc'),
    limit(limitCount)
  );

  return onSnapshot(q, 
    { includeMetadataChanges: true }, 
    (snapshot: QuerySnapshot<DocumentData>) => {
      const sales: Sale[] = [];
      snapshot.forEach((doc) => {
        const data = doc.data();
        sales.push({
          id: doc.id,
          receiptNumber: data.receiptNumber,
          customerName: data.customerName,
          customerPhone: data.customerPhone,
          items: data.items,
          subtotal: data.subtotal,
          discountTotal: data.discountTotal || 0,
          total: data.total || data.subtotal,
          paymentMethod: data.paymentMethod || 'Cash',
          amountPaid: data.amountPaid || 0,
          status: data.status || 'Lunas',
          note: data.note || '', // Map the note field
          createdAt: data.createdAt,
        });
      });
      onData(sales, snapshot.metadata.fromCache);
    },
    (error) => {
      if (onError) onError(error);
      else console.error("Firestore error:", error);
    }
  );
};

export const saveSaleToFirestore = async (
  saleData: Omit<Sale, 'id' | 'createdAt'>
): Promise<Sale> => {
  const cleanPhone = saleData.customerPhone ?? '';
  const cleanNote = saleData.note ?? '';

  const payload: Record<string, any> = {
    customerName: saleData.customerName || 'Pelanggan Umum',
    customerPhone: cleanPhone,
    items: saleData.items || [],
    subtotal: saleData.subtotal || 0,
    discountTotal: saleData.discountTotal || 0,
    total: saleData.total || 0,
    paymentMethod: saleData.paymentMethod || 'Cash',
    amountPaid: saleData.amountPaid || 0,
    status: saleData.status || 'Lunas',
    note: cleanNote,
    createdAt: serverTimestamp(),
  };

  if (saleData.receiptNumber) {
    payload.receiptNumber = saleData.receiptNumber;
  }

  Object.keys(payload).forEach(key => {
    if (payload[key] === undefined) {
      delete payload[key];
    }
  });

  const docRef = await addDoc(collection(db, SALES_COLLECTION), payload);
  
  return {
    id: docRef.id,
    ...saleData,
    customerPhone: cleanPhone,
    note: cleanNote,
    createdAt: new Date(),
  };
};

// --- Generic Helpers ---

const subscribeToCollection = <T>(
  colName: string, 
  onData: (data: T[]) => void,
  onError?: (error: FirestoreError) => void
) => {
  const q = query(collection(db, colName));
  return onSnapshot(
    q, 
    (snapshot) => {
      const items: T[] = [];
      snapshot.forEach((doc) => {
        items.push({ id: doc.id, ...doc.data() } as any);
      });
      onData(items);
    },
    (error) => {
      if (onError) onError(error);
      else console.warn(`Firestore subscription error on collection [${colName}]:`, error);
    }
  );
};

const saveDocument = async (colName: string, data: any) => {
  const { id, ...rest } = data;
  if(!id) throw new Error("ID required for " + colName);
  
  const cleanData: Record<string, any> = {};
  Object.keys(rest).forEach(key => {
    if (rest[key] !== undefined) {
      cleanData[key] = rest[key];
    }
  });

  // setDoc with { merge: true } creates or updates
  await setDoc(doc(db, colName, id), cleanData, { merge: true });
};

const deleteDocument = async (colName: string, id: string) => {
  await deleteDoc(doc(db, colName, id));
};

// --- Products Operations ---

export const subscribeToProducts = (onData: (data: Product[]) => void) => 
  subscribeToCollection<Product>(PRODUCTS_COLLECTION, onData);

export const saveProductToFirestore = async (product: Product) => 
  saveDocument(PRODUCTS_COLLECTION, product);

export const deleteProductFromFirestore = async (id: string) => 
  deleteDocument(PRODUCTS_COLLECTION, id);

// --- Inventory Operations ---

export const subscribeToInventory = (onData: (data: InventoryItem[]) => void) => 
  subscribeToCollection<InventoryItem>(INVENTORY_COLLECTION, onData);

export const saveInventoryToFirestore = async (item: InventoryItem) => 
  saveDocument(INVENTORY_COLLECTION, item);

export const deleteInventoryFromFirestore = async (id: string) => 
  deleteDocument(INVENTORY_COLLECTION, id);

// --- Customers Operations ---

export const subscribeToCustomers = (onData: (data: Customer[]) => void) => 
  subscribeToCollection<Customer>(CUSTOMERS_COLLECTION, onData);

export const saveCustomerToFirestore = async (customer: Customer) => 
  saveDocument(CUSTOMERS_COLLECTION, customer);

export const deleteCustomerFromFirestore = async (id: string) => 
  deleteDocument(CUSTOMERS_COLLECTION, id);

// --- Quick Templates Operations ---

export const subscribeToQuickTemplates = (onData: (data: QuickTransactionTemplate[]) => void) => 
  subscribeToCollection<QuickTransactionTemplate>(QUICK_TEMPLATES_COLLECTION, onData);

export const saveQuickTemplateToFirestore = async (template: QuickTransactionTemplate) => 
  saveDocument(QUICK_TEMPLATES_COLLECTION, template);

export const deleteQuickTemplateFromFirestore = async (id: string) => 
  deleteDocument(QUICK_TEMPLATES_COLLECTION, id);

// --- Store Config Operations ---

export const subscribeToStoreConfig = (onData: (config: StoreConfig | null) => void) => {
  return onSnapshot(
    doc(db, CONFIG_COLLECTION, STORE_CONFIG_DOC_ID), 
    (docSnap) => {
      if (docSnap.exists()) {
        onData(docSnap.data() as StoreConfig);
      } else {
        onData(null);
      }
    },
    (err) => {
      console.warn("Firestore store config error:", err);
      onData(null);
    }
  );
};

export const saveStoreConfigToFirestore = async (config: StoreConfig) => {
  await setDoc(doc(db, CONFIG_COLLECTION, STORE_CONFIG_DOC_ID), config, { merge: true });
};

// --- WhatsApp History Operations ---

export const subscribeToWAHistory = (onData: (data: WhatsAppHistory[]) => void) => {
    const q = query(
        collection(db, WA_HISTORY_COLLECTION),
        orderBy('timestamp', 'desc'),
        limit(50)
    );
    return onSnapshot(
      q, 
      (snapshot) => {
        const history: WhatsAppHistory[] = [];
        snapshot.forEach((doc) => {
            const data = doc.data();
            history.push({
                id: doc.id,
                phoneNumber: data.phoneNumber,
                message: data.message,
                timestamp: data.timestamp
            });
        });
        onData(history);
      },
      (err) => {
        console.warn("Firestore WA history error:", err);
        onData([]);
      }
    );
};

export const saveWAHistoryToFirestore = async (item: Omit<WhatsAppHistory, 'id' | 'timestamp'>) => {
    await addDoc(collection(db, WA_HISTORY_COLLECTION), {
        ...item,
        timestamp: serverTimestamp()
    });
};

export const clearWAHistory = async () => {
    const q = query(collection(db, WA_HISTORY_COLLECTION));
    const snapshot = await getDocs(q);
    const batch = writeBatch(db);
    snapshot.forEach((doc) => {
        batch.delete(doc.ref);
    });
    await batch.commit();
};

// --- Category Receipt Numbering Operations & Atomic Counter Transaction ---

export const RECEIPT_COUNTERS_COLLECTION = 'receipt_counters';

export const DEFAULT_CATEGORY_CODES: CategoryReceiptCode[] = [
  { id: 'CF', categoryName: 'Cetak Foto', code: 'CF', lastNumber: 0 },
  { id: 'FS', categoryName: 'Foto Studio', code: 'FS', lastNumber: 0 },
  { id: 'LM', categoryName: 'Laminating', code: 'LM', lastNumber: 0 },
  { id: 'FR', categoryName: 'Frame / Bingkai', code: 'FR', lastNumber: 0 },
  { id: 'PK', categoryName: 'Paket', code: 'PK', lastNumber: 0 },
  { id: 'DG', categoryName: 'Digital / Softcopy', code: 'DG', lastNumber: 0 },
  { id: 'UM', categoryName: 'Umum / Lainnya', code: 'UM', lastNumber: 0 },
];

export const getFallbackCategoryCode = (categoryName: string): string => {
  if (!categoryName) return 'UM';
  const norm = categoryName.toLowerCase().trim();
  if (norm.includes('cetak') && norm.includes('foto')) return 'CF';
  if (norm.includes('cetak')) return 'CF';
  if (norm.includes('studio') || norm.includes('foto')) return 'FS';
  if (norm.includes('laminating') || norm.includes('laminasi')) return 'LM';
  if (norm.includes('frame') || norm.includes('bingkai')) return 'FR';
  if (norm.includes('paket')) return 'PK';
  if (norm.includes('digital') || norm.includes('softcopy')) return 'DG';
  if (norm.includes('merchandise')) return 'FR';

  const words = categoryName.trim().split(/\s+/);
  if (words.length >= 2) {
    return (words[0][0] + words[1][0]).toUpperCase();
  } else if (categoryName.length >= 2) {
    return categoryName.slice(0, 2).toUpperCase();
  }
  return 'UM';
};

export const subscribeToCategoryReceiptCodes = (onData: (data: CategoryReceiptCode[]) => void) => {
  const q = query(collection(db, RECEIPT_COUNTERS_COLLECTION));
  return onSnapshot(
    q, 
    (snapshot) => {
      const list: CategoryReceiptCode[] = [];
      snapshot.forEach((docSnap) => {
        const d = docSnap.data();
        list.push({
          id: docSnap.id,
          categoryName: d.categoryName || docSnap.id,
          code: d.code || docSnap.id,
          lastNumber: typeof d.lastNumber === 'number' ? d.lastNumber : 0,
        });
      });

      if (list.length === 0 && typeof window !== 'undefined' && !localStorage.getItem('seed_receipt_counters_v1')) {
        localStorage.setItem('seed_receipt_counters_v1', 'true');
        DEFAULT_CATEGORY_CODES.forEach(async (item) => {
          try {
            await setDoc(doc(db, RECEIPT_COUNTERS_COLLECTION, item.code), {
              categoryName: item.categoryName,
              code: item.code,
              lastNumber: item.lastNumber,
              updatedAt: serverTimestamp()
            }, { merge: true });
          } catch (e) {
            console.warn("Failed seeding category code:", item.code, e);
          }
        });
        onData(DEFAULT_CATEGORY_CODES);
      } else {
        onData(list);
      }
    },
    (err) => {
      console.warn("Firestore category receipt codes error:", err);
      onData(DEFAULT_CATEGORY_CODES);
    }
  );
};

export const saveCategoryReceiptCodeToFirestore = async (item: CategoryReceiptCode) => {
  const code = item.code.trim().toUpperCase();
  if (!code) throw new Error("Kode kategori wajib diisi");
  await setDoc(doc(db, RECEIPT_COUNTERS_COLLECTION, code), {
    categoryName: item.categoryName,
    code: code,
    lastNumber: typeof item.lastNumber === 'number' ? item.lastNumber : 0,
    updatedAt: serverTimestamp()
  }, { merge: true });
};

export const deleteCategoryReceiptCodeFromFirestore = async (code: string) => {
  await deleteDoc(doc(db, RECEIPT_COUNTERS_COLLECTION, code));
};

export const resolveCategoryCode = (
  saleItems: any[] = [],
  categoryCodesList: CategoryReceiptCode[] = DEFAULT_CATEGORY_CODES
): { code: string; categoryName: string } => {
  const codesList = (categoryCodesList && categoryCodesList.length > 0) 
    ? categoryCodesList 
    : DEFAULT_CATEGORY_CODES;

  if (!saleItems || saleItems.length === 0) {
    const um = codesList.find(c => c.code === 'UM' || c.categoryName.toLowerCase().includes('umum')) || DEFAULT_CATEGORY_CODES[6];
    return { code: um.code.toUpperCase(), categoryName: um.categoryName };
  }

  const itemCategories = saleItems.map(it => (it.category || '').trim()).filter(Boolean);
  const itemNames = saleItems.map(it => (it.name || '').trim()).filter(Boolean);

  // 1. Exact match on item category against categoryName or code
  for (const cat of itemCategories) {
    const catLower = cat.toLowerCase();
    const match = codesList.find(c => 
      c.categoryName.toLowerCase() === catLower || 
      c.code.toLowerCase() === catLower
    );
    if (match) {
      return { code: match.code.toUpperCase(), categoryName: match.categoryName };
    }
  }

  // 2. Keyword/substring match on item category
  for (const cat of itemCategories) {
    const catLower = cat.toLowerCase();
    for (const c of codesList) {
      const cNameLower = c.categoryName.toLowerCase();
      if (
        cNameLower.includes(catLower) || 
        catLower.includes(cNameLower) ||
        (catLower.includes('cetak') && cNameLower.includes('cetak')) ||
        (catLower.includes('quick') && cNameLower.includes('quick')) ||
        (catLower.includes('studio') && cNameLower.includes('studio')) ||
        (catLower.includes('digital') && (cNameLower.includes('digital') || cNameLower.includes('softcopy'))) ||
        (catLower.includes('softcopy') && (cNameLower.includes('digital') || cNameLower.includes('softcopy'))) ||
        (catLower.includes('frame') && cNameLower.includes('frame')) ||
        (catLower.includes('bingkai') && cNameLower.includes('bingkai')) ||
        (catLower.includes('merchandise') && (cNameLower.includes('frame') || cNameLower.includes('bingkai'))) ||
        (catLower.includes('paket') && cNameLower.includes('paket')) ||
        (catLower.includes('laminat') && cNameLower.includes('laminat'))
      ) {
        return { code: c.code.toUpperCase(), categoryName: c.categoryName };
      }
    }
  }

  // 3. Keyword match on item names
  for (const name of itemNames) {
    const nameLower = name.toLowerCase();
    for (const c of codesList) {
      const cNameLower = c.categoryName.toLowerCase();
      if (
        (nameLower.includes('quick') && cNameLower.includes('quick')) ||
        (nameLower.includes('cetak') && cNameLower.includes('cetak')) ||
        (nameLower.includes('pas foto') && cNameLower.includes('cetak')) ||
        (nameLower.includes('softcopy') && (cNameLower.includes('digital') || cNameLower.includes('softcopy'))) ||
        (nameLower.includes('bingkai') && (cNameLower.includes('frame') || cNameLower.includes('bingkai'))) ||
        (nameLower.includes('frame') && (cNameLower.includes('frame') || cNameLower.includes('bingkai'))) ||
        (nameLower.includes('studio') && cNameLower.includes('studio')) ||
        (nameLower.includes('paket') && cNameLower.includes('paket')) ||
        (nameLower.includes('laminat') && cNameLower.includes('laminat'))
      ) {
        return { code: c.code.toUpperCase(), categoryName: c.categoryName };
      }
    }
  }

  // 4. Fallback using getFallbackCategoryCode or UM
  const firstCat = itemCategories[0] || 'Umum';
  const fallbackCode = getFallbackCategoryCode(firstCat);
  const matchFallback = codesList.find(c => c.code.toUpperCase() === fallbackCode.toUpperCase());
  if (matchFallback) {
    return { code: matchFallback.code.toUpperCase(), categoryName: matchFallback.categoryName };
  }

  const um = codesList.find(c => c.code === 'UM' || c.categoryName.toLowerCase().includes('umum')) || DEFAULT_CATEGORY_CODES[6];
  return { code: um.code.toUpperCase(), categoryName: um.categoryName };
};

export const issueReceiptNumberForSale = async (
  sale: Sale,
  categoryCodesParam?: CategoryReceiptCode[] | Record<string, string>
): Promise<string> => {
  // If sale already has an assigned receipt number, return it without modifying anything
  if (sale.receiptNumber) {
    return sale.receiptNumber;
  }

  let categoryCodesList: CategoryReceiptCode[] = [];
  if (Array.isArray(categoryCodesParam)) {
    categoryCodesList = categoryCodesParam;
  } else if (categoryCodesParam && typeof categoryCodesParam === 'object') {
    categoryCodesList = Object.entries(categoryCodesParam).map(([catName, code]) => ({
      id: code,
      categoryName: catName,
      code: code,
      lastNumber: 0
    }));
  }

  if (categoryCodesList.length === 0) {
    categoryCodesList = DEFAULT_CATEGORY_CODES;
  }

  const { code: categoryCode, categoryName } = resolveCategoryCode(sale.items, categoryCodesList);

  const counterDocRef = doc(db, RECEIPT_COUNTERS_COLLECTION, categoryCode);
  const saleDocRef = sale.id ? doc(db, 'sales', sale.id) : null;

  const generatedNumber = await runTransaction(db, async (transaction) => {
    // If sale doc exists, double check if receiptNumber was set concurrently
    if (saleDocRef) {
      const saleSnap = await transaction.get(saleDocRef);
      if (saleSnap.exists() && saleSnap.data().receiptNumber) {
        return saleSnap.data().receiptNumber as string;
      }
    }

    const counterSnap = await transaction.get(counterDocRef);
    let currentLast = 0;
    let storedCategoryName = categoryName;

    if (counterSnap.exists()) {
      const d = counterSnap.data();
      currentLast = typeof d.lastNumber === 'number' ? d.lastNumber : 0;
      if (d.categoryName) storedCategoryName = d.categoryName;
    }

    const nextNumber = currentLast + 1;
    const formattedNumber = `${categoryCode}-${String(nextNumber).padStart(6, '0')}`;

    // Atomic update of counter doc
    transaction.set(counterDocRef, {
      code: categoryCode,
      categoryName: storedCategoryName,
      lastNumber: nextNumber,
      updatedAt: serverTimestamp()
    }, { merge: true });

    // Atomic update of sale doc if exists
    if (saleDocRef) {
      transaction.update(saleDocRef, {
        receiptNumber: formattedNumber
      });
    }

    return formattedNumber;
  });

  return generatedNumber;
};