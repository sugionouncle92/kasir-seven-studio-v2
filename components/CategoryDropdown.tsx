import React, { useState, useRef, useEffect, useMemo } from 'react';

export type CategorySortOption = 'default' | 'az' | 'za' | 'newest' | 'oldest';

const SORT_STORAGE_KEY = 'studio_category_sort_preference';

interface CategoryDropdownProps {
  categories: string[];
  selectedCategory: string;
  onSelectCategory: (category: string) => void;
  onClearCategory: () => void;
  categoryCounts?: Record<string, number>;
  categoryTimestamps?: Record<string, number>;
  disabled?: boolean;
}

export const CategoryDropdown: React.FC<CategoryDropdownProps> = ({
  categories,
  selectedCategory,
  onSelectCategory,
  onClearCategory,
  categoryCounts = {},
  categoryTimestamps,
  disabled = false
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [highlightedIndex, setHighlightedIndex] = useState<number>(-1);
  const [dropDirection, setDropDirection] = useState<'down' | 'up'>('down');
  const [maxListHeight, setMaxListHeight] = useState<number>(260);

  // Preference for category sort order (persisted in localStorage)
  const [sortBy, setSortBy] = useState<CategorySortOption>(() => {
    try {
      const saved = localStorage.getItem(SORT_STORAGE_KEY);
      if (saved === 'az' || saved === 'za' || saved === 'newest' || saved === 'oldest' || saved === 'default') {
        return saved as CategorySortOption;
      }
    } catch {}
    return 'default';
  });

  const handleSortChange = (newSort: CategorySortOption) => {
    setSortBy(newSort);
    try {
      localStorage.setItem(SORT_STORAGE_KEY, newSort);
    } catch {}
  };

  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  // Effective creation timestamps mapping
  const effectiveTimestamps = useMemo(() => {
    if (categoryTimestamps && Object.keys(categoryTimestamps).length > 0) {
      return categoryTimestamps;
    }
    try {
      const raw = localStorage.getItem('studio_category_created_at');
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }, [categoryTimestamps]);

  const hasValidTimestamps = useMemo(() => {
    return Object.keys(effectiveTimestamps).length > 0;
  }, [effectiveTimestamps]);

  // Filtered and sorted categories
  const filteredCategories = useMemo(() => {
    let sorted = [...categories];

    switch (sortBy) {
      case 'az':
        sorted.sort((a, b) => a.localeCompare(b, 'id', { sensitivity: 'base', numeric: true }));
        break;
      case 'za':
        sorted.sort((a, b) => b.localeCompare(a, 'id', { sensitivity: 'base', numeric: true }));
        break;
      case 'newest':
        if (hasValidTimestamps) {
          sorted.sort((a, b) => {
            const timeA = effectiveTimestamps[a.toLowerCase()] ?? 0;
            const timeB = effectiveTimestamps[b.toLowerCase()] ?? 0;
            if (timeA !== timeB) return timeB - timeA;
            return categories.indexOf(a) - categories.indexOf(b);
          });
        }
        break;
      case 'oldest':
        if (hasValidTimestamps) {
          sorted.sort((a, b) => {
            const timeA = effectiveTimestamps[a.toLowerCase()] ?? Number.MAX_SAFE_INTEGER;
            const timeB = effectiveTimestamps[b.toLowerCase()] ?? Number.MAX_SAFE_INTEGER;
            if (timeA !== timeB) return timeA - timeB;
            return categories.indexOf(a) - categories.indexOf(b);
          });
        }
        break;
      case 'default':
      default:
        // maintain application default order
        break;
    }

    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase().trim();
      sorted = sorted.filter(c => c.toLowerCase().includes(query));
    }

    return sorted;
  }, [categories, sortBy, hasValidTimestamps, effectiveTimestamps, searchQuery]);

  // Calculate responsive dropdown position (up/down) and available viewport height
  useEffect(() => {
    if (!isOpen) return;

    const calculatePosition = () => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const viewportHeight = window.innerHeight;
      const spaceBelow = viewportHeight - rect.bottom;
      const spaceAbove = rect.top;

      // If space below is constrained (< 280px) and space above offers more room, open upwards
      if (spaceBelow < 280 && spaceAbove > spaceBelow) {
        setDropDirection('up');
        const availableHeight = Math.max(160, Math.min(320, spaceAbove - 35));
        setMaxListHeight(Math.max(120, availableHeight - 95));
      } else {
        setDropDirection('down');
        const availableHeight = Math.max(160, Math.min(320, spaceBelow - 25));
        setMaxListHeight(Math.max(120, availableHeight - 95));
      }
    };

    calculatePosition();
    window.addEventListener('resize', calculatePosition);
    window.addEventListener('scroll', calculatePosition, true);
    return () => {
      window.removeEventListener('resize', calculatePosition);
      window.removeEventListener('scroll', calculatePosition, true);
    };
  }, [isOpen]);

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

  // Keyboard navigation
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
        return next >= filteredCategories.length ? 0 : next;
      });
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIndex(prev => {
        const next = prev - 1;
        return next < 0 ? filteredCategories.length - 1 : next;
      });
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (highlightedIndex >= 0 && highlightedIndex < filteredCategories.length) {
        handleSelect(filteredCategories[highlightedIndex]);
      }
    }
  };

  // Scroll highlighted item into view
  useEffect(() => {
    if (highlightedIndex >= 0 && listRef.current) {
      const highlightedEl = listRef.current.children[highlightedIndex] as HTMLElement;
      if (highlightedEl) {
        highlightedEl.scrollIntoView({ block: 'nearest' });
      }
    }
  }, [highlightedIndex]);

  const handleSelect = (category: string) => {
    onSelectCategory(category);
    setIsOpen(false);
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    onClearCategory();
  };

  return (
    <div className="w-full relative" ref={containerRef} onKeyDown={handleKeyDown}>
      <label className="block text-[11px] font-bold text-gray-700 dark:text-gray-200 mb-1.5 uppercase tracking-wider">
        KATEGORI
      </label>

      {/* Main Select Button / Field */}
      <div
        tabIndex={disabled ? -1 : 0}
        onClick={() => !disabled && setIsOpen(prev => !prev)}
        className={`w-full min-h-[44px] h-[44px] px-3.5 py-2 bg-white dark:bg-gray-800 border ${
          isOpen
            ? 'border-blue-500 ring-2 ring-blue-500/20'
            : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
        } rounded-[11px] flex items-center justify-between cursor-pointer transition-all select-none shadow-xs focus:outline-none focus:ring-2 focus:ring-blue-500/30 ${
          disabled ? 'opacity-50 cursor-not-allowed bg-gray-50 dark:bg-gray-900' : ''
        }`}
        role="button"
        aria-expanded={isOpen}
      >
        <div className="flex items-center gap-2 overflow-hidden flex-1 mr-2">
          {/* Category Icon */}
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-4 w-4 text-blue-600 dark:text-blue-400 shrink-0"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
          </svg>

          {selectedCategory ? (
            <div className="flex items-center gap-2 truncate">
              <span className="font-bold text-xs sm:text-sm text-gray-900 dark:text-white truncate">
                {selectedCategory}
              </span>
              {categoryCounts[selectedCategory.toLowerCase()] !== undefined && (
                <span className="text-[10px] text-blue-600 dark:text-blue-400 font-medium shrink-0 bg-blue-50 dark:bg-blue-900/40 px-2 py-0.5 rounded-md">
                  {categoryCounts[selectedCategory.toLowerCase()]} produk/layanan
                </span>
              )}
            </div>
          ) : (
            <span className="text-xs sm:text-sm text-gray-400 dark:text-gray-500 font-medium">
              Pilih kategori...
            </span>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {/* Clear Button */}
          {selectedCategory && !disabled && (
            <button
              type="button"
              onClick={handleClear}
              className="p-1 text-gray-400 hover:text-red-500 dark:hover:text-red-400 rounded-full hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors mr-0.5 min-w-[28px] min-h-[28px] flex items-center justify-center"
              title="Hapus Kategori Terpilih"
              aria-label="Clear Category"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}

          {/* Chevron */}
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

      {/* Dropdown Popup */}
      {isOpen && (
        <div 
          className={`absolute left-0 right-0 z-[70] bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl shadow-2xl overflow-hidden animate-fadeIn flex flex-col ${
            dropDirection === 'up' ? 'bottom-full mb-1.5' : 'top-full mt-1.5'
          }`}
        >
          {/* Header Controls: Search & Urutan Kategori */}
          <div className="p-2 border-b border-gray-100 dark:border-gray-700 bg-gray-50/90 dark:bg-gray-800/95 sticky top-0 z-10 flex flex-col gap-2">
            {/* Quick Search */}
            <div className="flex items-center gap-2 bg-white dark:bg-gray-900 px-2.5 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 shadow-2xs">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-gray-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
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
                placeholder="Cari kategori..."
                className="w-full bg-transparent border-0 text-xs text-gray-800 dark:text-gray-100 placeholder-gray-400 focus:outline-none focus:ring-0 py-0.5 pr-1"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="text-xs text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 px-1"
                  aria-label="Hapus pencarian"
                >
                  &times;
                </button>
              )}
            </div>

            {/* Kontrol Urutan Kategori */}
            <div className="flex items-center justify-between gap-2 px-1 text-[11px]">
              <label 
                htmlFor="category-sort-select" 
                className="font-bold text-gray-600 dark:text-gray-300 uppercase tracking-wider shrink-0 flex items-center gap-1.5 cursor-pointer text-[10px] sm:text-[11px]"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5 text-gray-400 dark:text-gray-500 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4h13M3 8h9m-9 4h6m4 0l4-4m0 0l4 4m-4-4v12" />
                </svg>
                <span>URUTAN KATEGORI</span>
              </label>

              <select
                id="category-sort-select"
                value={sortBy}
                onChange={(e) => {
                  e.stopPropagation();
                  handleSortChange(e.target.value as CategorySortOption);
                }}
                onClick={(e) => e.stopPropagation()}
                className="bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-200 border border-gray-200 dark:border-gray-700 rounded-lg px-2 py-1 text-xs font-semibold focus:outline-none focus:ring-1.5 focus:ring-blue-500 cursor-pointer shadow-2xs max-w-[170px] truncate"
              >
                <option value="default">Default</option>
                <option value="az">A–Z</option>
                <option value="za">Z–A</option>
                <option value="newest" disabled={!hasValidTimestamps}>
                  Terbaru Ditambahkan {!hasValidTimestamps ? '(Waktu tdk ada)' : ''}
                </option>
                <option value="oldest" disabled={!hasValidTimestamps}>
                  Terlama Ditambahkan {!hasValidTimestamps ? '(Waktu tdk ada)' : ''}
                </option>
              </select>
            </div>
          </div>

          {/* Options List */}
          <div 
            ref={listRef} 
            style={{ maxHeight: `${maxListHeight}px` }}
            className="overflow-y-auto divide-y divide-gray-50 dark:divide-gray-700/50 overscroll-contain"
          >
            {filteredCategories.length === 0 ? (
              <div className="p-4 text-center text-xs text-gray-400 dark:text-gray-500 italic">
                {searchQuery ? `Tidak ada kategori "${searchQuery}".` : 'Belum ada kategori tersedia.'}
              </div>
            ) : (
              filteredCategories.map((cat, index) => {
                const count = categoryCounts[cat.toLowerCase()] || 0;
                const isSelected = cat.toLowerCase() === selectedCategory.toLowerCase();
                const isHighlighted = index === highlightedIndex;

                return (
                  <div
                    key={cat}
                    onClick={() => handleSelect(cat)}
                    onMouseEnter={() => setHighlightedIndex(index)}
                    className={`px-4 py-3 cursor-pointer transition-colors flex justify-between items-center group min-h-[44px] ${
                      isSelected
                        ? 'bg-blue-50/80 dark:bg-blue-900/30'
                        : isHighlighted
                        ? 'bg-gray-100 dark:bg-gray-700/60'
                        : 'hover:bg-gray-50 dark:hover:bg-gray-700/40'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0 pr-3">
                      <span className={`font-bold text-xs sm:text-sm truncate ${
                        isSelected ? 'text-blue-700 dark:text-blue-300' : 'text-gray-800 dark:text-gray-100'
                      }`}>
                        {cat}
                      </span>
                      {isSelected && (
                        <span className="text-[10px] bg-blue-600 text-white font-bold px-1.5 py-0.5 rounded uppercase tracking-wider shrink-0">
                          Dipilih
                        </span>
                      )}
                    </div>

                    <span className="text-[11px] text-gray-500 dark:text-gray-400 font-medium shrink-0 bg-gray-100 dark:bg-gray-700 px-2 py-0.5 rounded-md">
                      {count} produk/layanan
                    </span>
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

export default CategoryDropdown;
