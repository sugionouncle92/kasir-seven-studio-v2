import React, { useState, useRef, useEffect, useMemo } from 'react';
import { QuickTransactionTemplate, Product } from '../types';
import { formatRupiah } from '../utils/formatter';

interface TemplateDropdownProps {
  templates: QuickTransactionTemplate[];
  products?: Product[];
  selectedTemplateId: string | null;
  onSelectTemplate: (template: QuickTransactionTemplate) => void;
  onClearTemplate: () => void;
  onDeleteTemplate?: (id: string) => void;
  onEditTemplate?: (template: QuickTransactionTemplate) => void;
  disabled?: boolean;
  hideLabel?: boolean;
}

export const TemplateDropdown: React.FC<TemplateDropdownProps> = ({
  templates,
  products = [],
  selectedTemplateId,
  onSelectTemplate,
  onClearTemplate,
  onDeleteTemplate,
  onEditTemplate,
  disabled = false,
  hideLabel = false
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [highlightedIndex, setHighlightedIndex] = useState<number>(-1);
  const [openUpwards, setOpenUpwards] = useState(false);
  const [maxListHeight, setMaxListHeight] = useState(260);

  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  // Dynamic positioning & max height calculation
  useEffect(() => {
    if (isOpen && containerRef.current) {
      const updatePosition = () => {
        if (!containerRef.current) return;
        const rect = containerRef.current.getBoundingClientRect();
        const spaceBelow = window.innerHeight - rect.bottom;
        const spaceAbove = rect.top;

        // If space below is less than 280px and space above is larger, open upwards
        if (spaceBelow < 280 && spaceAbove > spaceBelow) {
          setOpenUpwards(true);
          setMaxListHeight(Math.max(140, Math.min(280, spaceAbove - 70)));
        } else {
          setOpenUpwards(false);
          setMaxListHeight(Math.max(140, Math.min(280, spaceBelow - 70)));
        }
      };

      updatePosition();
      window.addEventListener('resize', updatePosition);
      return () => window.removeEventListener('resize', updatePosition);
    }
  }, [isOpen]);

  // Selected template object
  const selectedTemplate = useMemo(() => {
    return templates.find(t => t.id === selectedTemplateId) || null;
  }, [templates, selectedTemplateId]);

  // Filtered templates based on search query
  const filteredTemplates = useMemo(() => {
    if (!searchQuery.trim()) return templates;
    const query = searchQuery.toLowerCase().trim();
    return templates.filter(t => t.name.toLowerCase().includes(query));
  }, [templates, searchQuery]);

  // Calculate total price for a template
  const getTemplateTotal = (template: QuickTransactionTemplate) => {
    return template.items.reduce((acc, item) => {
      const product = products.find(p => p.name.toLowerCase() === item.name.toLowerCase());
      const price = product ? product.price : item.price;
      const people = item.people || 1;
      const sub = (price * item.qty * people) - (item.discount || 0);
      return acc + Math.max(0, sub);
    }, 0);
  };

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Auto focus search input when opening
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 50);
      setHighlightedIndex(-1);
    } else {
      setSearchQuery('');
    }
  }, [isOpen]);

  // Keyboard Navigation
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (disabled) return;

    if (!isOpen) {
      if (e.key === 'Enter' || e.key === 'ArrowDown' || e.key === ' ') {
        e.preventDefault();
        setIsOpen(true);
      }
      return;
    }

    if (e.key === 'Escape') {
      e.preventDefault();
      setIsOpen(false);
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIndex(prev => {
        const next = prev + 1;
        return next >= filteredTemplates.length ? 0 : next;
      });
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIndex(prev => {
        const next = prev - 1;
        return next < 0 ? filteredTemplates.length - 1 : next;
      });
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (highlightedIndex >= 0 && highlightedIndex < filteredTemplates.length) {
        handleSelect(filteredTemplates[highlightedIndex]);
      }
    }
  };

  // Ensure highlighted option is scrolled into view
  useEffect(() => {
    if (highlightedIndex >= 0 && listRef.current) {
      const highlightedEl = listRef.current.children[highlightedIndex] as HTMLElement;
      if (highlightedEl) {
        highlightedEl.scrollIntoView({ block: 'nearest' });
      }
    }
  }, [highlightedIndex]);

  const handleSelect = (template: QuickTransactionTemplate) => {
    // If selecting a different template when one is already selected
    if (selectedTemplateId && selectedTemplateId !== template.id) {
      if (!window.confirm("Template sebelumnya akan diganti. Lanjutkan?")) {
        setIsOpen(false);
        return;
      }
    }
    onSelectTemplate(template);
    setIsOpen(false);
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    onClearTemplate();
  };

  return (
    <div className={`w-full relative ${isOpen ? 'z-50' : 'z-20'}`} ref={containerRef} onKeyDown={handleKeyDown}>
      {!hideLabel && (
        <label className="block text-[11px] font-bold text-gray-700 dark:text-gray-200 mb-1.5 uppercase tracking-wider">
          Load Template / Paket
        </label>
      )}

      {/* Main Select Button / Field */}
      <div
        tabIndex={disabled ? -1 : 0}
        onClick={() => !disabled && setIsOpen(prev => !prev)}
        className={`w-full min-h-[44px] h-[44px] px-3.5 py-2 bg-white dark:bg-gray-800 border ${
          isOpen ? 'border-blue-500 ring-2 ring-blue-500/20' : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
        } rounded-[11px] flex items-center justify-between cursor-pointer transition-all select-none shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 ${
          disabled ? 'opacity-50 cursor-not-allowed bg-gray-50 dark:bg-gray-900' : ''
        }`}
        role="button"
        aria-expanded={isOpen}
      >
        <div className="flex items-center gap-2 overflow-hidden flex-1 mr-2">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-4 w-4 text-blue-600 dark:text-blue-400 shrink-0"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
          </svg>

          {selectedTemplate ? (
            <div className="flex items-center gap-2 truncate">
              <span className="font-bold text-xs sm:text-sm text-gray-900 dark:text-white truncate">
                {selectedTemplate.name}
              </span>
              <span className="text-[10px] text-blue-600 dark:text-blue-400 font-medium shrink-0 bg-blue-50 dark:bg-blue-900/40 px-2 py-0.5 rounded-md">
                {selectedTemplate.items.length} item • {formatRupiah(getTemplateTotal(selectedTemplate))}
              </span>
            </div>
          ) : (
            <span className="text-xs sm:text-sm text-gray-400 dark:text-gray-500 font-medium">
              Pilih Template / Paket...
            </span>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {/* Clear Selection Button (×) */}
          {selectedTemplate && !disabled && (
            <button
              type="button"
              onClick={handleClear}
              className="p-1 text-gray-400 hover:text-red-500 dark:hover:text-red-400 rounded-full hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors mr-0.5 min-w-[28px] min-h-[28px] flex items-center justify-center"
              title="Clear Selection (Hapus Pilihan)"
              aria-label="Clear Selection"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}

          {/* Dropdown Chevron ▼ */}
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className={`h-4 w-4 text-gray-400 dark:text-gray-500 transition-transform duration-200 ${isOpen ? 'rotate-180 text-blue-600 dark:text-blue-400' : ''}`}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </div>
      </div>

      {/* Dropdown Popup Menu */}
      {isOpen && (
        <div 
          className={`absolute left-0 right-0 z-50 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl shadow-2xl overflow-hidden animate-fadeIn flex flex-col ${
            openUpwards ? 'bottom-full mb-1.5' : 'top-full mt-1.5'
          }`}
          style={{ maxHeight: `${maxListHeight + 60}px` }}
        >
          {/* Search Box */}
          <div className="p-2 border-b border-gray-100 dark:border-gray-700 bg-gray-50/70 dark:bg-gray-800/90 sticky top-0 z-10 flex items-center gap-2">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-gray-400 ml-2 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setHighlightedIndex(0);
              }}
              placeholder="Cari template / paket..."
              className="w-full bg-transparent border-0 text-xs text-gray-800 dark:text-gray-100 placeholder-gray-400 focus:outline-none focus:ring-0 py-1.5 pr-2"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="text-xs text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 px-1"
              >
                &times;
              </button>
            )}
          </div>

          {/* Options List */}
          <div 
            ref={listRef} 
            className="overflow-y-auto divide-y divide-gray-50 dark:divide-gray-700/50 overscroll-contain"
            style={{ maxHeight: `${maxListHeight}px` }}
          >
            {filteredTemplates.length === 0 ? (
              <div className="p-6 text-center text-xs text-gray-400 dark:text-gray-500 italic">
                {searchQuery ? 'Tidak ada template yang cocok.' : 'Belum ada template / paket.'}
              </div>
            ) : (
              filteredTemplates.map((tpl, index) => {
                const total = getTemplateTotal(tpl);
                const isSelected = tpl.id === selectedTemplateId;
                const isHighlighted = index === highlightedIndex;

                return (
                  <div
                    key={tpl.id}
                    onClick={() => handleSelect(tpl)}
                    onMouseEnter={() => setHighlightedIndex(index)}
                    className={`px-4 py-3 cursor-pointer transition-colors flex justify-between items-center group min-h-[52px] ${
                      isSelected
                        ? 'bg-blue-50/80 dark:bg-blue-900/30'
                        : isHighlighted
                        ? 'bg-gray-100 dark:bg-gray-700/60'
                        : 'hover:bg-gray-50 dark:hover:bg-gray-700/40'
                    }`}
                  >
                    <div className="flex-1 min-w-0 pr-3">
                      <div className="flex items-center gap-2">
                        <span className={`font-bold text-xs sm:text-sm truncate ${
                          isSelected ? 'text-blue-700 dark:text-blue-300' : 'text-gray-800 dark:text-gray-100'
                        }`}>
                          {tpl.name}
                        </span>
                        {isSelected && (
                          <span className="text-[10px] bg-blue-600 text-white font-bold px-1.5 py-0.5 rounded uppercase tracking-wider shrink-0">
                            Aktif
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 flex items-center gap-1">
                        <span>{tpl.items.length} item</span>
                        <span>•</span>
                        <span className="font-semibold text-gray-700 dark:text-gray-300">
                          Total {formatRupiah(total)}
                        </span>
                      </div>
                    </div>

                    {/* Action buttons: Edit & Delete */}
                    <div className="flex items-center gap-1 shrink-0">
                      {onEditTemplate && (
                        <button
                          type="button"
                          onMouseDown={(e) => {
                            e.stopPropagation();
                          }}
                          onClick={(e) => {
                            e.stopPropagation();
                            e.preventDefault();
                            onEditTemplate(tpl);
                            setIsOpen(false);
                          }}
                          className="text-amber-600 hover:text-amber-700 dark:text-amber-400 dark:hover:text-amber-300 bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/40 dark:hover:bg-amber-900/60 p-2 rounded-lg transition-colors min-w-[36px] min-h-[36px] flex items-center justify-center cursor-pointer shadow-xs"
                          title="Edit Template"
                          aria-label={`Edit template ${tpl.name}`}
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                          </svg>
                        </button>
                      )}

                      {onDeleteTemplate && (
                        <button
                          type="button"
                          onMouseDown={(e) => {
                            e.stopPropagation();
                          }}
                          onClick={(e) => {
                            e.stopPropagation();
                            e.preventDefault();
                            if (window.confirm(`Hapus template "${tpl.name}"?`)) {
                              onDeleteTemplate(tpl.id);
                              if (isSelected) {
                                onClearTemplate();
                              }
                            }
                          }}
                          className="text-red-500 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300 bg-red-50 hover:bg-red-100 dark:bg-red-950/40 dark:hover:bg-red-900/60 p-2 rounded-lg transition-colors min-w-[36px] min-h-[36px] flex items-center justify-center cursor-pointer shadow-xs"
                          title="Hapus Template"
                          aria-label={`Hapus template ${tpl.name}`}
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default TemplateDropdown;
