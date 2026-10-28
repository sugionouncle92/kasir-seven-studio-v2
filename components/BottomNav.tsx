import React, { useState } from 'react';

interface BottomNavProps {
  currentView: string;
  onChangeView: (view: string) => void;
  onOpenMore: () => void;
}

const BottomNav: React.FC<BottomNavProps> = ({ currentView, onChangeView, onOpenMore }) => {
  const [isVisible, setIsVisible] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('show_bottom_nav');
      return saved !== 'false';
    } catch {
      return true;
    }
  });

  const toggleVisibility = (visible: boolean) => {
    setIsVisible(visible);
    try {
      localStorage.setItem('show_bottom_nav', String(visible));
    } catch (e) {
      console.error(e);
    }
  };

  const primaryTabs = [
    {
      id: 'pos',
      label: 'Kasir',
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
        </svg>
      )
    },
    {
      id: 'dashboard',
      label: 'Dasbor',
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
        </svg>
      )
    },
    {
      id: 'history',
      label: 'Riwayat',
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      )
    },
    {
      id: 'quicklink',
      label: 'QuickLink WA',
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
        </svg>
      )
    },
  ];

  const isMoreActive = !primaryTabs.some(tab => tab.id === currentView);

  return (
    <>
      {/* Floating Button to Show Bottom Navigation when Hidden */}
      {!isVisible && (
        <button
          type="button"
          onClick={() => toggleVisibility(true)}
          title="Tampilkan Navigasi Bawah"
          className="fixed bottom-4 right-4 z-40 lg:hidden bg-blue-600 hover:bg-blue-700 active:scale-95 text-white p-3.5 rounded-full shadow-xl flex items-center justify-center transition-all duration-300 animate-fadeIn cursor-pointer"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 15l7-7 7 7" />
          </svg>
        </button>
      )}

      {/* Bottom Navigation Bar */}
      <div 
        className={`fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur-md border-t border-gray-200 z-30 lg:hidden shadow-[0_-4px_20px_rgba(0,0,0,0.05)] transition-transform duration-300 ease-in-out ${
          isVisible ? 'translate-y-0 opacity-100' : 'translate-y-full opacity-0 pointer-events-none'
        }`}
      >
        {/* Toggle / Hide Handle attached to top-right of the Bottom Nav */}
        <button
          type="button"
          onClick={() => toggleVisibility(false)}
          title="Sembunyikan Navigasi Bawah"
          className="absolute -top-3.5 right-4 bg-white border border-gray-200 text-gray-500 hover:text-blue-600 hover:border-blue-300 rounded-full px-2.5 py-0.5 text-[10px] font-medium shadow-xs flex items-center gap-1 z-40 transition-all active:scale-95 cursor-pointer"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 9l-7 7-7-7" />
          </svg>
          <span>Sembunyikan</span>
        </button>

        <div className="grid grid-cols-5 h-16 max-w-md mx-auto">
          {primaryTabs.map((tab) => {
            const isActive = currentView === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => onChangeView(tab.id)}
                className={`flex flex-col items-center justify-center min-h-[44px] transition-colors ${
                  isActive ? 'text-blue-600 font-bold' : 'text-gray-500 hover:text-gray-800'
                }`}
              >
                <div className={`p-1 rounded-xl transition-transform ${isActive ? 'scale-110 bg-blue-50' : ''}`}>
                  {tab.icon}
                </div>
                <span className="text-[10px] tracking-tight mt-0.5">{tab.label}</span>
              </button>
            );
          })}

          <button
            onClick={onOpenMore}
            className={`flex flex-col items-center justify-center min-h-[44px] transition-colors ${
              isMoreActive ? 'text-blue-600 font-bold' : 'text-gray-500 hover:text-gray-800'
            }`}
          >
            <div className={`p-1 rounded-xl transition-transform ${isMoreActive ? 'scale-110 bg-blue-50' : ''}`}>
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </div>
            <span className="text-[10px] tracking-tight mt-0.5">Menu Lain</span>
          </button>
        </div>
      </div>
    </>
  );
};

export default BottomNav;
