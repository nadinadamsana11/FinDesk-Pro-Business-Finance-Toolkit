import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Search, X } from 'lucide-react';
import { FORMULA_LIBRARY } from '../../data/formulas';
import { CATEGORY_BY_ID, type ToolCategoryId, type ToolId } from '../../data/tools';
import { fuzzyMatch } from '../../utils/formatters';

interface FormulaModalProps {
  open: boolean;
  onClose: () => void;
  onOpenTool: (toolId: ToolId) => void;
}

export const FormulaModal: React.FC<FormulaModalProps> = ({
  open,
  onClose,
  onOpenTool,
}) => {
  const [query, setQuery] = useState('');
  const [catFilter, setCatFilter] = useState<ToolCategoryId | 'ALL'>('ALL');

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const filtered = useMemo(() => {
    return FORMULA_LIBRARY.filter((item) => {
      if (catFilter !== 'ALL' && item.category !== catFilter) return false;
      if (!query.trim()) return true;
      const hay = `${item.title} ${item.equation} ${item.variables
        .map((v) => `${v.symbol} ${v.meaning}`)
        .join(' ')}`;
      return fuzzyMatch(query, hay) > 0;
    });
  }, [query, catFilter]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Quick Formula Reference Sheet"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 no-print"
    >
      <div
        className="absolute inset-0 bg-black/75 backdrop-blur-xs"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="relative z-10 w-full max-w-3xl max-h-[85vh] rounded-2xl border border-[#2A3140] bg-[#14171D] shadow-2xl flex flex-col overflow-hidden">
        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-[#2A3140]">
          <div>
            <h2 className="text-base font-bold text-[#F8FAFC]">
              Quick Formula Cheat Sheet
            </h2>
            <p className="text-xs text-[#94A3B8] mt-0.5">
              Core equations, variable keys, and direct calculator shortcuts.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close formula sheet"
            className="p-2 rounded-lg text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#1C212B] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-5 py-3 border-b border-[#2A3140] flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter formulas (EOQ, CAPM, CCC, YTM)..."
              aria-label="Filter formulas in modal"
              className="w-full rounded-lg border border-[#2A3140] bg-[#1C212B] pl-9 pr-3 py-2 text-sm text-[#F8FAFC] placeholder-[#64748B] focus:border-[#10B981] focus:outline-none"
            />
          </div>
          <div className="flex items-center gap-1 bg-[#0B0D10] p-1 rounded-lg border border-[#2A3140] overflow-x-auto">
            {(['ALL', 'A', 'B', 'C', 'D', 'E'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCatFilter(cat)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  catFilter === cat
                    ? 'bg-[#1C212B] text-[#10B981]'
                    : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                }`}
              >
                {cat === 'ALL' ? 'All' : cat}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-[#2A3140]">
          {filtered.length === 0 ? (
            <div className="px-5 py-12 text-center text-sm text-[#94A3B8]">
              No matching formulas found for “{query}”.
            </div>
          ) : (
            filtered.map((item) => (
              <div key={item.id} className="px-5 py-4 space-y-2.5">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="text-[11px] text-[#94A3B8] mb-0.5">
                      Category {item.category} · {CATEGORY_BY_ID[item.category].shortTitle}
                    </div>
                    <h3 className="text-sm font-semibold text-[#F8FAFC]">
                      {item.title}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onOpenTool(item.toolId);
                      onClose();
                    }}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#10B981] hover:text-[#34D399] whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>Open Tool</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="rounded-lg bg-[#0B0D10] border border-[#2A3140] px-3.5 py-2.5 font-mono text-xs sm:text-sm text-[#E2E8F0] overflow-x-auto">
                  {item.equation}
                </div>

                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#94A3B8]">
                  {item.variables.map((v) => (
                    <span key={v.symbol}>
                      <span className="font-mono font-semibold text-[#CBD5E1]">
                        {v.symbol}
                      </span>{' '}
                      = {v.meaning}
                    </span>
                  ))}
                </div>
                {item.example && (
                  <div className="text-xs text-[#64748B] font-mono">
                    Example: {item.example}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
