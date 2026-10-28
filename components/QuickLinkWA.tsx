import React, { useState, useRef, useEffect } from 'react';
import { Customer, WhatsAppHistory } from '../types';

interface QuickLinkWAProps {
  history: WhatsAppHistory[];
  customers: Customer[];
  initialPhone?: string;
  onSaveHistory: (item: Omit<WhatsAppHistory, 'id' | 'timestamp'>) => Promise<void>;
  onClearHistory: () => Promise<void>;
}

const QuickLinkWA: React.FC<QuickLinkWAProps> = ({ history, customers, initialPhone = '', onSaveHistory, onClearHistory }) => {
  const [activeTab, setActiveTab] = useState<'recent' | 'saved'>('recent');
  const [phoneNumber, setPhoneNumber] = useState(initialPhone);

  useEffect(() => {
    if (initialPhone) {
      setPhoneNumber(initialPhone);
    }
  }, [initialPhone]);
  const [message, setMessage] = useState('');
  const [countryCode, setCountryCode] = useState('+62');
  const [filteredCustomers, setFilteredCustomers] = useState<Customer[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [showQR, setShowQR] = useState(false);
  const [qrCodeUrl, setQrCodeUrl] = useState('');
  const [showTemplates, setShowTemplates] = useState(false);
  
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const templates = [
    "_*Ping...*_",
    "Assalamualaikum, Fotonya sudah bisa diambil kak, Trims...",
    "Assalamualaikum, Ini File fotonya kak (..), Trims...",
    "Assalamualaikum, Ini link fotonya kak (..), Trims...",
    "Assalamualaikum, Ini link fotonya kak (..), dipilih sesuai jumlah cetak ya kak, Trims....",
    "Berikut pricelist paket foto terbaru kami."
  ];

  const handleInsertTemplate = (tpl: string) => {
    setMessage(prev => prev + (prev ? '\n' : '') + tpl);
    textareaRef.current?.focus();
  };

  const handleAIInsert = () => {
    // Simulated AI response since we don't have a backend AI
    const greetings = [
      "Halo! Selamat siang, ada yang bisa kami bantu dari Seven Studio?",
      "Hi! Terima kasih telah menghubungi Seven Studio. Bagaimana kami bisa membantu momen spesial Anda hari ini?",
      "Selamat pagi! Seven Studio siap melayani kebutuhan fotografi Anda."
    ];
    const random = greetings[Math.floor(Math.random() * greetings.length)];
    setMessage(prev => (prev ? prev + '\n' + random : random));
  };

  const insertFormat = (tag: string) => {
      const el = textareaRef.current;
      if (!el) return;
      
      const start = el.selectionStart;
      const end = el.selectionEnd;
      const text = el.value;
      const before = text.substring(0, start);
      const sel = text.substring(start, end);
      const after = text.substring(end);
      
      let newText = '';
      if (tag === 'code') {
          newText = `${before}\`\`\`${sel}\`\`\`${after}`;
      } else {
          newText = `${before}${tag}${sel}${tag}${after}`;
      }
      
      setMessage(newText);
      
      // Restore focus and selection
      setTimeout(() => {
          el.focus();
          el.setSelectionRange(start + tag.length, end + tag.length);
      }, 0);
  };

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const val = e.target.value;
      setPhoneNumber(val);

      if (val && val.length >= 2) {
          const search = val.toLowerCase().trim();
          const matches = customers.filter(c => {
              const cName = c.name.toLowerCase();
              const cPhone = c.phone.replace(/\D/g, ''); 
              const searchDigits = search.replace(/\D/g, '');
              
              return cName.includes(search) || 
                     c.phone.includes(search) || 
                     (searchDigits.length > 2 && cPhone.includes(searchDigits));
          });
          setFilteredCustomers(matches);
          setShowSuggestions(matches.length > 0);
      } else {
          setShowSuggestions(false);
      }
  };

  const handleSelectSuggestion = (c: Customer) => {
      setPhoneNumber(c.phone);
      setShowSuggestions(false);
  };

  const handleBlurInput = () => {
      setTimeout(() => setShowSuggestions(false), 200);
  };

  const getCleanNumber = () => {
      if (!phoneNumber) return '';
      let cleanNum = phoneNumber.replace(/\D/g, '');
      const codeClean = countryCode.replace(/\D/g, '');
      
      if (cleanNum.startsWith('0')) {
          cleanNum = codeClean + cleanNum.slice(1);
      } else if (!cleanNum.startsWith(codeClean)) {
          cleanNum = codeClean + cleanNum;
      }
      return cleanNum;
  };

  const handleChat = async () => {
    if (!phoneNumber) {
        alert("Masukkan nomor telepon terlebih dahulu.");
        return;
    }

    const cleanNum = getCleanNumber();
    const encodedMsg = encodeURIComponent(message);
    const url = `https://wa.me/${cleanNum}?text=${encodedMsg}`;
    
    // Save to history
    await onSaveHistory({
        phoneNumber: cleanNum,
        message: message
    });

    window.open(url, '_blank');
  };

  const handleCopyLink = async () => {
    if (!phoneNumber) {
        alert("Masukkan nomor telepon terlebih dahulu.");
        return;
    }
    const cleanNum = getCleanNumber();
    const encodedMsg = encodeURIComponent(message);
    const url = `https://wa.me/${cleanNum}?text=${encodedMsg}`;

    try {
        await navigator.clipboard.writeText(url);
        alert("Link berhasil disalin ke clipboard!");
    } catch (err) {
        alert("Gagal menyalin link. Pastikan browser mendukung akses clipboard.");
    }
  };

  const handleShareLink = async () => {
    if (!phoneNumber) {
        alert("Masukkan nomor telepon terlebih dahulu.");
        return;
    }
    const cleanNum = getCleanNumber();
    const encodedMsg = encodeURIComponent(message);
    const url = `https://wa.me/${cleanNum}?text=${encodedMsg}`;

    if (navigator.share) {
        try {
            await navigator.share({
                title: 'WhatsApp Chat',
                text: message || 'Chat on WhatsApp',
                url: url,
            });
        } catch (error) {
            // Share cancelled or failed
        }
    } else {
        alert("Browser Anda tidak mendukung fitur sharing native.");
    }
  };

  const handleShowQR = () => {
    if (!phoneNumber) {
        alert("Masukkan nomor telepon terlebih dahulu.");
        return;
    }
    const cleanNum = getCleanNumber();
    const encodedMsg = encodeURIComponent(message);
    const url = `https://wa.me/${cleanNum}?text=${encodedMsg}`;
    
    // Using qrserver API
    setQrCodeUrl(`https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(url)}`);
    setShowQR(true);
  };

  const handleSavedContactClick = (phone: string) => {
      setPhoneNumber(phone);
  };

  const formatDate = (ts: any) => {
      if (!ts) return '';
      const date = ts.toDate ? ts.toDate() : new Date(ts);
      return date.toLocaleString('id-ID', {
          day: '2-digit', month: '2-digit', year: 'numeric',
          hour: '2-digit', minute: '2-digit'
      }).replace(',', ' •');
  };

  return (
    <div className="p-3 sm:p-6 md:p-8 h-full flex flex-col pb-20 lg:pb-8 overflow-y-auto">
       <div className="flex items-center justify-center mb-4 sm:mb-6">
          <div className="text-center">
              <h1 className="text-xl sm:text-2xl font-bold text-gray-800">QuickLink WA</h1>
              <p className="text-xs sm:text-sm text-gray-500 mt-1">Start a WhatsApp chat instantly without saving the number</p>
              <div className="mt-2.5 inline-flex items-center gap-2 px-3 py-1 rounded-full bg-green-50 text-green-700 text-[11px] font-semibold border border-green-200">
                  <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
                  Online Mode (Synced)
              </div>
          </div>
       </div>

       <div className="flex-1 grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 lg:gap-8 max-w-5xl mx-auto w-full">
            {/* Left Panel: Input */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 sm:p-6 flex flex-col h-full">
                
                {/* Phone Input */}
                <div className="mb-4 sm:mb-6 relative z-20">
                    <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-2">Phone Number</label>
                    <div className="flex gap-2.5 sm:gap-3 relative">
                        <select 
                            value={countryCode}
                            onChange={(e) => setCountryCode(e.target.value)}
                            className="bg-gray-50 border border-gray-200 text-gray-700 text-xs sm:text-sm rounded-xl focus:ring-green-500 focus:border-green-500 block p-3 outline-none w-24 min-h-[44px]"
                        >
                            <option value="+62">ID +62</option>
                            <option value="+1">US +1</option>
                            <option value="+60">MY +60</option>
                            <option value="+65">SG +65</option>
                        </select>
                        <div className="relative w-full">
                            <input 
                                type="text" 
                                value={phoneNumber}
                                onChange={handlePhoneChange}
                                onBlur={handleBlurInput}
                                className="bg-white border border-gray-200 text-gray-900 text-base sm:text-lg rounded-xl focus:ring-green-500 focus:border-green-500 block w-full p-3 outline-none min-h-[44px]" 
                                placeholder="812-3456-7890" 
                                autoComplete="off"
                            />
                            {/* Autocomplete Dropdown */}
                            {showSuggestions && (
                                <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-xl shadow-xl max-h-60 overflow-y-auto z-50 animate-fadeIn">
                                    <div className="px-4 py-2 bg-gray-50 border-b border-gray-100 text-[10px] font-bold text-gray-500 uppercase tracking-wider">
                                        Ditemukan di Kontak
                                    </div>
                                    {filteredCustomers.map(c => (
                                        <div 
                                            key={c.id}
                                            onClick={() => handleSelectSuggestion(c)}
                                            className="px-4 py-3 hover:bg-green-50 cursor-pointer border-b border-gray-50 last:border-0 transition-colors group flex justify-between items-center"
                                        >
                                            <div>
                                                <div className="font-semibold text-gray-800 text-sm group-hover:text-green-700">{c.name}</div>
                                                <div className="text-xs text-gray-500 flex items-center gap-1">
                                                    <span className="opacity-50">📞</span> {c.phone}
                                                </div>
                                            </div>
                                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-gray-300 group-hover:text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                            </svg>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Message Input */}
                <div className="flex-1 flex flex-col z-10">
                    <div className="flex justify-between items-center mb-2">
                        <label className="text-xs font-bold text-gray-700 uppercase tracking-wider">Message (Optional)</label>
                        {/* Formatting Tools */}
                        <div className="flex gap-1 bg-gray-50 p-1 rounded-lg">
                            <button onClick={() => insertFormat('*')} className="p-1.5 hover:bg-gray-200 rounded text-xs font-bold min-h-[32px] min-w-[32px]" title="Bold">*B*</button>
                            <button onClick={() => insertFormat('_')} className="p-1.5 hover:bg-gray-200 rounded text-xs italic min-h-[32px] min-w-[32px]" title="Italic">_I_</button>
                            <button onClick={() => insertFormat('~')} className="p-1.5 hover:bg-gray-200 rounded text-xs line-through min-h-[32px] min-w-[32px]" title="Strikethrough">~S~</button>
                            <button onClick={() => insertFormat('code')} className="p-1.5 hover:bg-gray-200 rounded text-xs font-mono min-h-[32px] min-w-[32px]" title="Monospace">&lt;&gt;</button>
                        </div>
                    </div>
                    
                    <div className="flex gap-2 mb-3 relative">
                        <div className="relative">
                            <button 
                                onClick={() => setShowTemplates(!showTemplates)}
                                className="flex items-center gap-1.5 px-3 py-2 bg-gray-50 text-gray-600 rounded-xl text-xs font-semibold hover:bg-gray-100 border border-gray-200 transition-colors min-h-[38px]"
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                </svg>
                                Templates
                            </button>
                            {showTemplates && (
                                <>
                                    <div className="fixed inset-0 z-30" onClick={() => setShowTemplates(false)}></div>
                                    <div className="absolute top-full left-0 mt-2 w-72 bg-white border border-gray-200 rounded-xl shadow-xl z-40 overflow-hidden animate-fadeIn flex flex-col max-h-80">
                                        <div className="bg-gray-50 px-4 py-2 border-b border-gray-100 text-[10px] font-bold text-gray-500 uppercase tracking-wider flex justify-between items-center">
                                            <span>Pilih Pesan Cepat</span>
                                        </div>
                                        <div className="overflow-y-auto">
                                            {templates.map((tpl, idx) => (
                                                <button
                                                    key={idx}
                                                    onClick={() => {
                                                        handleInsertTemplate(tpl);
                                                        setShowTemplates(false);
                                                    }}
                                                    className="w-full text-left px-4 py-3 text-xs text-gray-700 hover:bg-blue-50 hover:text-blue-700 border-b border-gray-50 last:border-0 transition-colors leading-relaxed"
                                                >
                                                    {tpl}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                </>
                            )}
                        </div>
                        <button 
                            onClick={handleAIInsert}
                            className="flex items-center gap-1.5 px-3 py-2 bg-yellow-50 text-yellow-700 rounded-xl text-xs font-semibold hover:bg-yellow-100 border border-yellow-200 transition-colors min-h-[38px]"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                            </svg>
                            AI Assistant
                        </button>
                    </div>

                    <div className="relative flex-1 min-h-[120px]">
                        <textarea 
                            ref={textareaRef}
                            value={message}
                            onChange={(e) => setMessage(e.target.value)}
                            className="w-full h-full p-3.5 bg-gray-50 border border-gray-200 rounded-xl focus:ring-green-500 focus:border-green-500 outline-none resize-none text-gray-700 text-sm"
                            placeholder="Hello! I would like to..."
                        ></textarea>
                        <div className="absolute bottom-3 right-3 text-[10px] text-gray-400">
                            {message.length} chars
                        </div>
                    </div>
                </div>

                {/* Actions */}
                <div className="mt-4 sm:mt-6 flex gap-2.5 z-10">
                    <button 
                        onClick={handleChat}
                        className="flex-1 bg-green-600 hover:bg-green-700 active:bg-green-800 text-white font-bold py-3 px-4 rounded-xl flex items-center justify-center gap-2 transition-colors min-h-[44px] shadow-md shadow-green-600/20"
                    >
                         <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                        </svg>
                        Chat
                    </button>
                    <div className="flex gap-1.5">
                        <button onClick={handleCopyLink} className="p-2.5 border border-gray-200 rounded-xl hover:bg-gray-50 text-gray-500 min-h-[44px] min-w-[44px] flex items-center justify-center" title="Copy Link">
                             <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                            </svg>
                        </button>
                         <button onClick={handleShareLink} className="p-2.5 border border-gray-200 rounded-xl hover:bg-gray-50 text-gray-500 min-h-[44px] min-w-[44px] flex items-center justify-center" title="Share">
                             <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
                            </svg>
                        </button>
                        <button onClick={handleShowQR} className="p-2.5 border border-gray-200 rounded-xl hover:bg-gray-50 text-gray-500 min-h-[44px] min-w-[44px] flex items-center justify-center" title="Scan QR Code">
                             <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" />
                            </svg>
                        </button>
                    </div>
                </div>
            </div>

            {/* Right Panel: History */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 flex flex-col h-full">
                {/* Tabs */}
                <div className="flex items-center justify-between border-b border-gray-100 pb-1 mb-4">
                    <div className="flex gap-6">
                        <button 
                            onClick={() => setActiveTab('recent')}
                            className={`pb-3 text-sm font-semibold transition-colors relative ${activeTab === 'recent' ? 'text-green-600' : 'text-gray-400 hover:text-gray-600'}`}
                        >
                            Recent Chats
                            {activeTab === 'recent' && <span className="absolute bottom-0 left-0 w-full h-0.5 bg-green-500 rounded-full"></span>}
                        </button>
                         <button 
                            onClick={() => setActiveTab('saved')}
                            className={`pb-3 text-sm font-semibold transition-colors relative ${activeTab === 'saved' ? 'text-green-600' : 'text-gray-400 hover:text-gray-600'}`}
                        >
                            Saved Contacts
                             {activeTab === 'saved' && <span className="absolute bottom-0 left-0 w-full h-0.5 bg-green-500 rounded-full"></span>}
                        </button>
                    </div>
                    {activeTab === 'recent' && (
                        <button onClick={onClearHistory} className="text-xs text-red-500 hover:text-red-700 font-medium pb-2">
                            Clear
                        </button>
                    )}
                </div>

                {/* List Content */}
                <div className="flex-1 overflow-y-auto space-y-3 pr-2">
                    {activeTab === 'recent' ? (
                        history.length === 0 ? (
                            <div className="flex flex-col items-center justify-center h-full text-gray-300">
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12 mb-3 opacity-20" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                                <p className="text-sm">No recent chats.</p>
                            </div>
                        ) : (
                            history.map(item => (
                                <div key={item.id} className="group p-4 rounded-xl bg-white border border-gray-50 hover:border-green-100 hover:bg-green-50/30 transition-all cursor-pointer shadow-sm hover:shadow-md" onClick={() => handleSavedContactClick(item.phoneNumber)}>
                                    <div className="flex justify-between items-start mb-1">
                                        <div className="font-bold text-gray-800">+{item.phoneNumber}</div>
                                        <div className="text-[10px] text-gray-400">{formatDate(item.timestamp)}</div>
                                    </div>
                                    <div className="text-xs text-gray-500 italic truncate">
                                        "{item.message || 'No message'}"
                                    </div>
                                </div>
                            ))
                        )
                    ) : (
                        customers.length === 0 ? (
                             <div className="flex flex-col items-center justify-center h-full text-gray-300">
                                <p className="text-sm">No saved contacts found.</p>
                            </div>
                        ) : (
                             customers.map(c => (
                                <div key={c.id} className="group p-4 rounded-xl bg-white border border-gray-50 hover:border-green-100 hover:bg-green-50/30 transition-all cursor-pointer shadow-sm" onClick={() => handleSavedContactClick(c.phone)}>
                                    <div className="flex justify-between items-start mb-1">
                                        <div className="font-bold text-gray-800">{c.name}</div>
                                        <div className="text-xs text-gray-400 group-hover:text-green-600">{c.phone}</div>
                                    </div>
                                    {c.email && <div className="text-xs text-gray-400">{c.email}</div>}
                                </div>
                            ))
                        )
                    )}
                </div>
            </div>
       </div>
       
       {/* QR Code Modal */}
       {showQR && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setShowQR(false)}>
            <div className="bg-white rounded-2xl p-6 max-w-sm w-full shadow-2xl flex flex-col items-center animate-fadeIn" onClick={e => e.stopPropagation()}>
                <div className="flex items-center gap-2 mb-4 text-gray-800">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" />
                    </svg>
                    <h3 className="text-lg font-bold">Scan to Chat</h3>
                </div>
                
                <div className="bg-white p-2 rounded-xl border border-gray-100 shadow-inner mb-4">
                     <img src={qrCodeUrl} alt="WhatsApp QR Code" className="w-64 h-64 object-contain" />
                </div>
                
                <p className="text-sm text-gray-500 text-center mb-6 leading-relaxed">
                    Arahkan kamera HP pelanggan ke kode QR ini untuk memulai chat WhatsApp langsung ke nomor <br/>
                    <strong className="text-gray-800">{countryCode} {phoneNumber}</strong>
                </p>
                
                <button 
                    onClick={() => setShowQR(false)}
                    className="w-full py-3 bg-gray-100 hover:bg-gray-200 text-gray-800 font-bold rounded-xl transition-colors"
                >
                    Tutup
                </button>
            </div>
        </div>
       )}
    </div>
  );
};

export default QuickLinkWA;