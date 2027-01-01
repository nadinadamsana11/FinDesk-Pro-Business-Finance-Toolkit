import React, { useMemo, useState } from 'react';
import { ArrowRight, Search } from 'lucide-react';
import { FORMULA_LIBRARY } from '../../data/formulas';
import {
  CATEGORY_BY_ID,
  TOOL_BY_ID,
  TOOL_CATEGORIES,
  type ToolCategoryId,
  type ToolId,
} from '../../data/tools';
import { fuzzyMatch } from '../../utils/formatters';
import { ToolHeader } from '../Common/SharedUI';

interface FormulaCheatSheetProps {
  isFavorite: boolean;
  onToggleFavorite: () => void;
  onSelectTool: (id: ToolId) => void;
}

export const FormulaCheatSheet: React.FC<FormulaCheatSheetProps> = ({
  isFavorite,
  onToggleFavorite,
  onSelectTool,
}) => {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<ToolCategoryId | 'ALL'>('ALL');

  const filtered = useMemo(() => {
    return FORMULA_LIBRARY.filter((item) => {
      if (category !== 'ALL' && item.category !== category) return false;
      if (!query.trim()) return true;
      const hay = `${item.title} ${item.equation} ${item.variables
        .map((v) => `${v.symbol} ${v.meaning}`)
        .join(' ')}`;
      return fuzzyMatch(query, hay) > 0;
    });
  }, [query, category]);

  const handleCopy = () => {
    const text = filtered
      .map((f) => `${f.title}\n${f.equation}\n${f.variables.map((v) => `${v.symbol}: ${v.meaning}`).join('; ')}`)
      .join('\n\n');
    navigator.clipboard?.writeText(text).catch(() => {});
  };

  return (
    <div className="space-y-6">
      <ToolHeader
        tool={TOOL_BY_ID['formula-sheet']}
        isFavorite={isFavorite}
        onToggleFavorite={onToggleFavorite}
        onReset={() => {
          setQuery('');
          setCategory('ALL');
        }}
        onCopyResults={handleCopy}
        onPrint={() => window.print()}
      />

      <section className="rounded-xl border border-[#2A3140] bg-[#14171D] p-4 flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between no-print">
        <div className="relative flex-1 max-w-lg">
          <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search equations or variable symbols (e.g., WACC, EOQ, DSO)..."
            aria-label="Search formula cheat sheet"
            className="w-full rounded-lg border border-[#2A3140] bg-[#1C212B] pl-9 pr-3 py-2 text-sm text-[#F8FAFC] placeholder-[#64748B] focus:border-[#10B981] focus:outline-none"
          />
        </div>
        <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#0B0D10] border border-[#2A3140]">
          <button
            type="button"
            onClick={() => setCategory('ALL')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
              category === 'ALL' ? 'bg-[#1C212B] text-[#10B981]' : 'text-[#94A3B8] hover:text-[#F8FAFC]'
            }`}
          >
            All ({FORMULA_LIBRARY.length})
          </button>
          {TOOL_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategory(cat.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                category === cat.id ? 'bg-[#1C212B] text-[#10B981]' : 'text-[#94A3B8] hover:text-[#F8FAFC]'
              }`}
            >
              {cat.id}. {cat.shortTitle}
            </button>
          ))}
        </div>
      </section>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-[#2A3140] bg-[#14171D] p-12 text-center text-sm text-[#94A3B8]">
          No formulas match “{query}”. Try searching for NPV, BEP, ROA, or YTM.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filtered.map((item) => (
            <article
              key={item.id}
              className="rounded-xl border border-[#2A3140] bg-[#14171D] p-5 flex flex-col justify-between gap-4 print-surface"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-[11px] text-[#94A3B8] mb-0.5">
                      Category {item.category} · {CATEGORY_BY_ID[item.category].shortTitle}
                    </div>
                    <h2 className="text-base font-semibold text-[#F8FAFC]">
                      {item.title}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectTool(item.toolId)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#10B981] hover:text-[#34D399] whitespace-nowrap shrink-0 cursor-pointer no-print"
                  >
                    <span>Launch</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="rounded-lg bg-[#0B0D10] border border-[#2A3140] px-3.5 py-2.5 font-mono text-xs sm:text-[13px] text-[#E2E8F0] overflow-x-auto">
                  {item.equation}
                </div>

                <dl className="space-y-1 text-xs text-[#94A3B8]">
                  {item.variables.map((v) => (
                    <div key={v.symbol} className="flex gap-2">
                      <dt className="font-mono font-semibold text-[#CBD5E1] shrink-0 min-w-[60px]">
                        {v.symbol}
                      </dt>
                      <dd>{v.meaning}</dd>
                    </div>
                  ))}
                </dl>
              </div>

              {item.example && (
                <div className="pt-3 border-t border-[#2A3140] text-xs font-mono text-[#64748B]">
                  {item.example}
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
