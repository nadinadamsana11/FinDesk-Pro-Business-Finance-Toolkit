import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  X,
} from 'lucide-react';
import { TOOLS, CATEGORY_BY_ID, type ToolId } from '../../data/tools';
import { CURRENCIES, fuzzyMatch, type CurrencyCode } from '../../utils/formatters';

interface HeaderProps {
  activeTool: ToolId;
  onSelectTool: (id: ToolId) => void;
  currency: CurrencyCode;
  onChangeCurrency: (code: CurrencyCode) => void;
  onOpenFormulaModal: () => void;
  sidebarCollapsed: boolean;
  onToggleSidebarCollapse: () => void;
  onOpenMobileSidebar: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  onSelectTool,
  currency,
  onChangeCurrency,
  onOpenFormulaModal,
  sidebarCollapsed,
  onToggleSidebarCollapse,
  onOpenMobileSidebar,
}) => {
  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [highlightedIdx, setHighlightedIdx] = useState(0);
  const searchRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const results = useMemo(() => {
    const q = query.trim();
    if (!q) return TOOLS.slice(0, 7);
    return TOOLS.map((tool) => {
      const hay = `${tool.name} ${tool.shortName} ${tool.description} ${tool.keywords.join(' ')}`;
      return { tool, score: fuzzyMatch(q, hay) };
    })
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .map((x) => x.tool)
      .slice(0, 8);
  }, [query]);

  useEffect(() => {
    setHighlightedIdx(0);
  }, [query]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
        setSearchOpen(true);
      }
    };
    const onClickOutside = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onClickOutside);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onClickOutside);
    };
  }, []);

  const chooseTool = (id: ToolId) => {
    onSelectTool(id);
    setQuery('');
    setSearchOpen(false);
    inputRef.current?.blur();
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIdx((prev) => Math.min(results.length - 1, prev + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIdx((prev) => Math.max(0, prev - 1));
    } else if (e.key === 'Enter' && results[highlightedIdx]) {
      e.preventDefault();
      chooseTool(results[highlightedIdx].id);
    } else if (e.key === 'Escape') {
      setSearchOpen(false);
      inputRef.current?.blur();
    }
  };

  return (
    <header className="sticky top-0 z-30 h-16 bg-[#0B0D10]/95 backdrop-blur-sm border-b border-[#2A3140] px-4 lg:px-6 flex items-center justify-between gap-3 lg:gap-6 no-print">
      {/* Left: Toggle + Instant Fuzzy Search */}
      <div className="flex items-center gap-3 flex-1 min-w-0 max-w-xl">
        <button
          type="button"
          onClick={onOpenMobileSidebar}
          aria-label="Open navigation menu"
          className="lg:hidden p-2 rounded-lg border border-[#2A3140] bg-[#14171D] text-[#CBD5E1] hover:text-[#F8FAFC] shrink-0 cursor-pointer"
        >
          <Menu className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={onToggleSidebarCollapse}
          aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="hidden lg:inline-flex p-2 rounded-lg border border-[#2A3140] bg-[#14171D] text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#1C212B] transition-colors shrink-0 cursor-pointer"
        >
          {sidebarCollapsed ? (
            <PanelLeftOpen className="w-4 h-4" />
          ) : (
            <PanelLeftClose className="w-4 h-4" />
          )}
        </button>

        <div ref={searchRef} className="relative flex-1 min-w-0">
          <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onFocus={() => setSearchOpen(true)}
            onChange={(e) => {
              setQuery(e.target.value);
              setSearchOpen(true);
            }}
            onKeyDown={handleSearchKeyDown}
            placeholder="Search calculators (WACC, NPV, EOQ, ratios)..."
            aria-label="Search calculators"
            className="w-full rounded-lg border border-[#2A3140] bg-[#14171D] pl-9 pr-14 py-2 text-sm text-[#F8FAFC] placeholder-[#64748B] focus:border-[#10B981] focus:outline-none focus:ring-1 focus:ring-[#10B981]/40 transition-colors"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 rounded text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          ) : (
            <kbd className="hidden sm:inline-block absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] font-mono text-[#64748B] px-1.5 py-0.5 rounded border border-[#2A3140] bg-[#1C212B]">
              ⌘K
            </kbd>
          )}

          {searchOpen && (
            <div
              role="listbox"
              aria-label="Search results"
              className="absolute left-0 right-0 mt-2 rounded-xl border border-[#2A3140] bg-[#14171D] shadow-2xl overflow-hidden z-40 max-h-[340px] overflow-y-auto"
            >
              {results.length === 0 ? (
                <div className="px-4 py-6 text-center text-xs text-[#94A3B8]">
                  No calculators matching “{query}”.
                </div>
              ) : (
                <ul className="divide-y divide-[#2A3140]/60">
                  {results.map((tool, idx) => (
                    <li key={tool.id}>
                      <button
                        type="button"
                        role="option"
                        aria-selected={idx === highlightedIdx}
                        onClick={() => chooseTool(tool.id)}
                        onMouseEnter={() => setHighlightedIdx(idx)}
                        className={`w-full px-4 py-2.5 text-left transition-colors cursor-pointer ${
                          idx === highlightedIdx ? 'bg-[#1C212B]' : 'hover:bg-[#1C212B]/60'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-medium text-[#F8FAFC] truncate">
                            {tool.name}
                          </span>
                          <span className="text-[11px] text-[#94A3B8] shrink-0">
                            {CATEGORY_BY_ID[tool.category].shortTitle}
                          </span>
                        </div>
                        <p className="text-xs text-[#94A3B8] truncate mt-0.5">
                          {tool.description}
                        </p>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Right: Currency Selector + Quick Formula Sheet Toggle */}
      <div className="flex items-center gap-2.5 shrink-0">
        <div className="flex items-center">
          <label htmlFor="global-currency" className="sr-only">
            Display currency
          </label>
          <select
            id="global-currency"
            value={currency}
            onChange={(e) => onChangeCurrency(e.target.value as CurrencyCode)}
            className="rounded-lg border border-[#2A3140] bg-[#14171D] px-2.5 py-2 text-xs font-mono font-medium text-[#F8FAFC] hover:bg-[#1C212B] focus:border-[#10B981] focus:outline-none cursor-pointer"
          >
            {(Object.keys(CURRENCIES) as CurrencyCode[]).map((code) => (
              <option key={code} value={code} className="bg-[#14171D] text-[#F8FAFC]">
                {CURRENCIES[code].label}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={onOpenFormulaModal}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#6366F1]/40 bg-[#6366F1]/14 px-3 py-2 text-xs font-semibold text-[#C7D2FE] hover:bg-[#6366F1]/25 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <BookOpen className="w-3.5 h-3.5 shrink-0" />
          <span className="hidden sm:inline">Formula Sheet</span>
          <span className="sm:hidden">Formulas</span>
        </button>
      </div>
    </header>
  );
};
