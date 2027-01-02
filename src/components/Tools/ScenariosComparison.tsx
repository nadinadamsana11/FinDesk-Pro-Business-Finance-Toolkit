import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowUpRight,
  Check,
  Copy,
  GitCompareArrows,
  Pencil,
  Printer,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { TOOL_BY_ID, TOOLS } from '../../data/tools';
import type { CalculatorToolId, SavedScenario } from '../../types/scenarios';
import {
  computeScenarioDelta,
  evaluateScenarioSnapshot,
} from '../../utils/scenarioEngine';
import {
  formatAxisCurrency,
  formatCurrency,
  formatNumber,
  fuzzyMatch,
  type CurrencyCode,
} from '../../utils/formatters';
import { CHART_COLORS, CHART_TOOLTIP_STYLE } from '../Common/SharedUI';

interface ScenariosComparisonProps {
  scenarios: SavedScenario[];
  currency: CurrencyCode;
  initialToolFilter?: CalculatorToolId | null;
  onLoadScenario: (scenario: SavedScenario) => void;
  onRenameScenario: (id: string, name: string) => void;
  onDuplicateScenario: (scenario: SavedScenario) => void;
  onDeleteScenario: (id: string) => void;
  onOpenCalculator: (toolId: CalculatorToolId) => void;
}

const MAX_COMPARE = 4;
const BAR_PALETTE = [
  CHART_COLORS.emerald,
  CHART_COLORS.indigo,
  CHART_COLORS.amber,
  '#38BDF8',
];

export const ScenariosComparison: React.FC<ScenariosComparisonProps> = ({
  scenarios,
  currency,
  initialToolFilter = null,
  onLoadScenario,
  onRenameScenario,
  onDuplicateScenario,
  onDeleteScenario,
  onOpenCalculator,
}) => {
  const availableToolIds = useMemo(() => {
    const counts = new Map<CalculatorToolId, number>();
    for (const s of scenarios) {
      counts.set(s.toolId, (counts.get(s.toolId) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([id, count]) => ({ id, count }));
  }, [scenarios]);

  const [selectedTool, setSelectedTool] = useState<CalculatorToolId | 'ALL'>(() => {
    if (initialToolFilter && scenarios.some((s) => s.toolId === initialToolFilter)) {
      return initialToolFilter;
    }
    return availableToolIds[0]?.id ?? 'ALL';
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>(() => {
    const targetTool =
      initialToolFilter && scenarios.some((s) => s.toolId === initialToolFilter)
        ? initialToolFilter
        : availableToolIds[0]?.id;
    if (!targetTool) return [];
    return scenarios
      .filter((s) => s.toolId === targetTool)
      .slice(0, 3)
      .map((s) => s.id);
  });

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [copied, setCopied] = useState(false);

  const visibleScenarios = useMemo(() => {
    return scenarios.filter((s) => {
      if (selectedTool !== 'ALL' && s.toolId !== selectedTool) return false;
      if (!searchQuery.trim()) return true;
      const toolName = TOOL_BY_ID[s.toolId]?.name ?? '';
      return fuzzyMatch(searchQuery, `${s.name} ${s.notes ?? ''} ${toolName}`) > 0;
    });
  }, [scenarios, selectedTool, searchQuery]);

  // Ensure active selection contains only valid scenarios of the same tool
  const activeSelection = useMemo(() => {
    const valid = selectedIds
      .map((id) => scenarios.find((s) => s.id === id))
      .filter((s): s is SavedScenario => Boolean(s));
    if (valid.length === 0) return [];
    const anchorTool = valid[0].toolId;
    return valid.filter((s) => s.toolId === anchorTool).slice(0, MAX_COMPARE);
  }, [selectedIds, scenarios]);

  const comparisonToolId: CalculatorToolId | null =
    activeSelection.length > 0 ? activeSelection[0].toolId : null;

  const evaluatedSelection = useMemo(
    () =>
      activeSelection.map((scenario) => ({
        scenario,
        snapshot: evaluateScenarioSnapshot(scenario.toolId, scenario.inputs, currency),
      })),
    [activeSelection, currency]
  );

  const chartSeries = useMemo(() => {
    return evaluatedSelection
      .filter((item) => item.snapshot.headlineRaw !== null && item.snapshot.headlineRaw !== undefined)
      .map((item, idx) => ({
        name: item.scenario.name.length > 18 ? `${item.scenario.name.slice(0, 17)}…` : item.scenario.name,
        fullName: item.scenario.name,
        value: Number(item.snapshot.headlineRaw ?? 0),
        color: BAR_PALETTE[idx % BAR_PALETTE.length],
      }));
  }, [evaluatedSelection]);

  const toggleSelect = (scenario: SavedScenario) => {
    setSelectedIds((prev) => {
      if (prev.includes(scenario.id)) {
        return prev.filter((id) => id !== scenario.id);
      }
      // If picking a scenario from a different calculator, switch comparison group cleanly
      const firstExisting = scenarios.find((s) => prev.includes(s.id));
      if (firstExisting && firstExisting.toolId !== scenario.toolId) {
        setSelectedTool(scenario.toolId);
        return [scenario.id];
      }
      if (prev.length >= MAX_COMPARE) {
        return [...prev.slice(1), scenario.id];
      }
      return [...prev, scenario.id];
    });
  };

  const handleSelectToolTab = (tool: CalculatorToolId | 'ALL') => {
    setSelectedTool(tool);
    if (tool !== 'ALL') {
      const matching = scenarios.filter((s) => s.toolId === tool).slice(0, 3);
      setSelectedIds(matching.map((s) => s.id));
    }
  };

  const startRename = (s: SavedScenario) => {
    setEditingId(s.id);
    setEditingName(s.name);
  };

  const commitRename = (id: string) => {
    const trimmed = editingName.trim();
    if (trimmed) {
      onRenameScenario(id, trimmed);
    }
    setEditingId(null);
  };

  const handleCopyComparison = () => {
    if (evaluatedSelection.length === 0 || !comparisonToolId) return;
    const baseline = evaluatedSelection[0].snapshot;
    const toolName = TOOL_BY_ID[comparisonToolId].name;
    const lines = [
      `FinDesk Pro — Scenario Comparison (${toolName})`,
      `Scenarios: ${evaluatedSelection.map((e) => e.scenario.name).join(' vs ')}`,
      '',
      'Assumptions:',
      ...baseline.assumptions.map((row, idx) => {
        const vals = evaluatedSelection
          .map((e) => `${e.scenario.name}: ${e.snapshot.assumptions[idx]?.value ?? '—'}`)
          .join(' | ');
        return `  ${row.label} → ${vals}`;
      }),
      '',
      'Key Outputs:',
      ...baseline.outputs.map((row, idx) => {
        const vals = evaluatedSelection
          .map((e) => `${e.scenario.name}: ${e.snapshot.outputs[idx]?.value ?? '—'}`)
          .join(' | ');
        return `  ${row.label} → ${vals}`;
      }),
    ];
    navigator.clipboard?.writeText(lines.join('\n')).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const headlineUnit = evaluatedSelection[0]?.snapshot.outputs.find(
    (o) => o.label === evaluatedSelection[0].snapshot.headlineLabel
  )?.unit;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 pb-6 border-b border-[#2A3140] lg:flex-row lg:items-end lg:justify-between print-surface">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs text-[#94A3B8] mb-1.5">
            <span>Workspace</span>
            <span aria-hidden="true">·</span>
            <span>{scenarios.length} saved locally</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-[#F8FAFC] leading-tight">
            Saved Scenarios & Side-by-Side Comparison
          </h1>
          <p className="mt-1.5 text-sm text-[#94A3B8] max-w-2xl leading-relaxed">
            Select up to {MAX_COMPARE} saved scenarios from the same calculator to compare assumptions, outputs, and variance against your baseline.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0 no-print">
          <button
            type="button"
            disabled={evaluatedSelection.length === 0}
            onClick={handleCopyComparison}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-[#2A3140] bg-[#14171D] text-[#F8FAFC] hover:bg-[#1C212B] disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-[#10B981]" />
                <span className="text-[#10B981]">Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-[#94A3B8]" />
                <span>Copy Comparison</span>
              </>
            )}
          </button>

          <button
            type="button"
            disabled={evaluatedSelection.length === 0}
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#10B981] text-[#0B0D10] hover:bg-[#059669] disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Export Report / Print PDF</span>
          </button>
        </div>
      </div>

      {/* Empty global state */}
      {scenarios.length === 0 ? (
        <section className="rounded-xl border border-[#2A3140] bg-[#14171D] p-10 text-center space-y-4">
          <div className="w-11 h-11 rounded-xl bg-[#1C212B] border border-[#2A3140] flex items-center justify-center mx-auto">
            <GitCompareArrows className="w-5 h-5 text-[#10B981]" />
          </div>
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-[#F8FAFC]">
              No saved scenarios yet
            </h2>
            <p className="text-sm text-[#94A3B8] max-w-md mx-auto">
              Open any calculator, adjust your assumptions, and click Save Scenario to build a library you can compare side by side.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenCalculator('loan-amortization')}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-[#10B981] text-[#0B0D10] hover:bg-[#059669] transition-colors cursor-pointer"
          >
            <span>Open Loan Calculator</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </section>
      ) : (
        <>
          {/* Filter Bar */}
          <section className="rounded-xl border border-[#2A3140] bg-[#14171D] p-4 flex flex-col lg:flex-row gap-3 lg:items-center lg:justify-between no-print">
            <div className="relative flex-1 max-w-sm">
              <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter saved scenarios..."
                aria-label="Filter saved scenarios"
                className="w-full rounded-lg border border-[#2A3140] bg-[#1C212B] pl-9 pr-3 py-2 text-sm text-[#F8FAFC] placeholder-[#64748B] focus:border-[#10B981] focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#0B0D10] border border-[#2A3140]">
              <button
                type="button"
                onClick={() => handleSelectToolTab('ALL')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  selectedTool === 'ALL'
                    ? 'bg-[#1C212B] text-[#10B981]'
                    : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                }`}
              >
                All ({scenarios.length})
              </button>
              {availableToolIds.map(({ id, count }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleSelectToolTab(id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    selectedTool === id
                      ? 'bg-[#1C212B] text-[#10B981]'
                      : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                  }`}
                >
                  {TOOL_BY_ID[id].shortName} ({count})
                </button>
              ))}
            </div>
          </section>

          {/* Saved Scenarios Picker Grid */}
          <section className="space-y-3 no-print">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-[#F8FAFC]">
                Select Scenarios to Compare ({activeSelection.length}/{MAX_COMPARE} selected)
              </h2>
              {activeSelection.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedIds([])}
                  className="text-xs text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
                >
                  Clear selection
                </button>
              )}
            </div>

            {visibleScenarios.length === 0 ? (
              <div className="rounded-xl border border-[#2A3140] bg-[#14171D] p-8 text-center text-sm text-[#94A3B8]">
                No saved scenarios match “{searchQuery}”.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
                {visibleScenarios.map((scenario) => {
                  const isSelected = activeSelection.some((s) => s.id === scenario.id);
                  const selectionIdx = activeSelection.findIndex((s) => s.id === scenario.id);
                  const snapshot = evaluateScenarioSnapshot(scenario.toolId, scenario.inputs, currency);
                  const tool = TOOLS.find((t) => t.id === scenario.toolId);
                  const isEditing = editingId === scenario.id;

                  return (
                    <div
                      key={scenario.id}
                      className={`rounded-xl border p-4 flex flex-col justify-between gap-3 transition-colors ${
                        isSelected
                          ? 'border-[#10B981]/60 bg-[#14171D]'
                          : 'border-[#2A3140] bg-[#14171D] hover:border-[#3A4458]'
                      }`}
                    >
                      <div className="space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <label className="flex items-start gap-2.5 cursor-pointer min-w-0 flex-1">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => toggleSelect(scenario)}
                              aria-label={`Select scenario ${scenario.name} for comparison`}
                              className="mt-1 w-4 h-4 accent-[#10B981] rounded cursor-pointer shrink-0"
                            />
                            <div className="min-w-0 flex-1">
                              {isEditing ? (
                                <div className="flex items-center gap-1.5" onClick={(e) => e.preventDefault()}>
                                  <input
                                    type="text"
                                    autoFocus
                                    value={editingName}
                                    onChange={(e) => setEditingName(e.target.value)}
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter') commitRename(scenario.id);
                                      if (e.key === 'Escape') setEditingId(null);
                                    }}
                                    aria-label="Rename scenario input"
                                    className="w-full rounded border border-[#10B981] bg-[#1C212B] px-2 py-0.5 text-sm text-[#F8FAFC] focus:outline-none"
                                  />
                                  <button
                                    type="button"
                                    aria-label="Save scenario name"
                                    onClick={() => commitRename(scenario.id)}
                                    className="p-1 text-[#10B981] cursor-pointer"
                                  >
                                    <Check className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    aria-label="Cancel rename"
                                    onClick={() => setEditingId(null)}
                                    className="p-1 text-[#94A3B8] cursor-pointer"
                                  >
                                    <X className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              ) : (
                                <div className="text-sm font-semibold text-[#F8FAFC] truncate">
                                  {scenario.name}
                                </div>
                              )}
                              <div className="text-[11px] text-[#94A3B8] mt-0.5 flex items-center gap-1.5 flex-wrap">
                                <span>{tool?.shortName}</span>
                                {isSelected && selectionIdx === 0 && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span className="text-[#10B981] font-medium">Baseline</span>
                                  </>
                                )}
                              </div>
                            </div>
                          </label>

                          <div className="text-right shrink-0">
                            <div className="text-[10px] text-[#94A3B8]">
                              {snapshot.headlineLabel}
                            </div>
                            <div className="text-sm font-mono tabular-nums font-semibold text-[#10B981]">
                              {snapshot.headlineValue}
                            </div>
                          </div>
                        </div>

                        {scenario.notes && (
                          <p className="text-xs text-[#94A3B8] line-clamp-2 pl-6">
                            {scenario.notes}
                          </p>
                        )}
                      </div>

                      <div className="pt-2.5 border-t border-[#2A3140] flex items-center justify-between gap-2 text-xs">
                        <button
                          type="button"
                          onClick={() => onLoadScenario(scenario)}
                          className="inline-flex items-center gap-1 font-medium text-[#10B981] hover:text-[#34D399] cursor-pointer"
                        >
                          <span>Load in Calculator</span>
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </button>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => startRename(scenario)}
                            aria-label={`Rename ${scenario.name}`}
                            className="p-1.5 rounded text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#1C212B] cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDuplicateScenario(scenario)}
                            aria-label={`Duplicate ${scenario.name}`}
                            className="p-1.5 rounded text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#1C212B] cursor-pointer"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteScenario(scenario.id)}
                            aria-label={`Delete ${scenario.name}`}
                            className="p-1.5 rounded text-[#94A3B8] hover:text-rose-400 hover:bg-[#1C212B] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Side-by-Side Comparison Matrix */}
          {evaluatedSelection.length === 0 ? (
            <section className="rounded-xl border border-[#2A3140] bg-[#14171D] p-8 text-center text-sm text-[#94A3B8]">
              Check one or more saved scenarios above to inspect their assumptions and key outputs side by side.
            </section>
          ) : (
            <div className="space-y-6">
              {comparisonToolId && (
                <section className="rounded-xl border border-[#2A3140] bg-[#14171D] overflow-hidden print-surface">
                  <div className="px-5 py-4 border-b border-[#2A3140] flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="text-sm font-semibold text-[#F8FAFC]">
                        Side-by-Side Matrix — {TOOL_BY_ID[comparisonToolId].name}
                      </h2>
                      <p className="text-xs text-[#94A3B8] mt-0.5">
                        {evaluatedSelection.length >= 2
                          ? `Comparing against baseline: ${evaluatedSelection[0].scenario.name}`
                          : 'Select one more scenario from the same calculator to see side-by-side variances.'}
                      </p>
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead className="bg-[#1C212B] text-[#94A3B8]">
                        <tr>
                          <th className="px-5 py-3 font-medium min-w-[180px]">Metric / Assumption</th>
                          {evaluatedSelection.map((item, idx) => (
                            <th
                              key={item.scenario.id}
                              className="px-5 py-3 font-medium text-right min-w-[170px]"
                            >
                              <div className="text-[#F8FAFC] font-semibold text-xs">
                                {item.scenario.name}
                              </div>
                              <div className="text-[10px] text-[#94A3B8] mt-0.5">
                                {idx === 0 ? 'Baseline' : `Scenario ${idx + 1}`}
                              </div>
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#2A3140]/70">
                        {/* Section: Key Assumptions */}
                        <tr className="bg-[#0B0D10]/70">
                          <td
                            colSpan={evaluatedSelection.length + 1}
                            className="px-5 py-2 text-[11px] font-semibold text-[#94A3B8]"
                          >
                            Input Assumptions
                          </td>
                        </tr>
                        {evaluatedSelection[0].snapshot.assumptions.map((baseRow, rIdx) => (
                          <tr key={`a-${baseRow.key}`} className="hover:bg-[#1C212B]/35">
                            <td className="px-5 py-2.5 text-[#CBD5E1] font-medium">
                              {baseRow.label}
                            </td>
                            {evaluatedSelection.map((item, sIdx) => {
                              const cell = item.snapshot.assumptions[rIdx];
                              const delta =
                                sIdx > 0
                                  ? computeScenarioDelta(
                                      baseRow.rawValue,
                                      cell?.rawValue,
                                      baseRow.unit,
                                      currency
                                    )
                                  : null;
                              const changed = delta && delta.direction !== 'flat';
                              return (
                                <td
                                  key={`${item.scenario.id}-a-${baseRow.key}`}
                                  className="px-5 py-2.5 text-right font-mono tabular-nums"
                                >
                                  <div className={changed ? 'text-[#F8FAFC] font-semibold' : 'text-[#CBD5E1]'}>
                                    {cell?.value ?? '—'}
                                  </div>
                                  {changed && (
                                    <div className="text-[10px] text-[#818CF8] mt-0.5">
                                      {delta.formatted}
                                    </div>
                                  )}
                                </td>
                              );
                            })}
                          </tr>
                        ))}

                        {/* Section: Key Outputs */}
                        <tr className="bg-[#0B0D10]/70">
                          <td
                            colSpan={evaluatedSelection.length + 1}
                            className="px-5 py-2 text-[11px] font-semibold text-[#10B981]"
                          >
                            Calculated Outputs & Variance vs. Baseline
                          </td>
                        </tr>
                        {evaluatedSelection[0].snapshot.outputs.map((baseRow, rIdx) => (
                          <tr key={`o-${baseRow.key}`} className="hover:bg-[#1C212B]/35">
                            <td className="px-5 py-3 text-[#F8FAFC] font-medium">
                              {baseRow.label}
                            </td>
                            {evaluatedSelection.map((item, sIdx) => {
                              const cell = item.snapshot.outputs[rIdx];
                              const delta =
                                sIdx > 0
                                  ? computeScenarioDelta(
                                      baseRow.rawValue,
                                      cell?.rawValue,
                                      baseRow.unit,
                                      currency
                                    )
                                  : null;
                              const isFavorable =
                                delta &&
                                delta.direction !== 'flat' &&
                                typeof baseRow.higherIsBetter === 'boolean'
                                  ? baseRow.higherIsBetter
                                    ? delta.direction === 'up'
                                    : delta.direction === 'down'
                                  : null;
                              const deltaColor =
                                isFavorable === true
                                  ? 'text-[#34D399]'
                                  : isFavorable === false
                                  ? 'text-rose-400'
                                  : 'text-[#94A3B8]';

                              return (
                                <td
                                  key={`${item.scenario.id}-o-${baseRow.key}`}
                                  className="px-5 py-3 text-right font-mono tabular-nums"
                                >
                                  <div className="text-[#F8FAFC] font-semibold">
                                    {cell?.value ?? '—'}
                                  </div>
                                  {sIdx > 0 && delta && delta.direction !== 'flat' && (
                                    <div className={`text-[10px] font-medium mt-0.5 ${deltaColor}`}>
                                      {delta.formatted}
                                      {isFavorable === true
                                        ? ' (Better)'
                                        : isFavorable === false
                                        ? ' (Worse)'
                                        : ''}
                                    </div>
                                  )}
                                  {sIdx > 0 && delta && delta.direction === 'flat' && (
                                    <div className="text-[10px] text-[#64748B] mt-0.5">
                                      No change
                                    </div>
                                  )}
                                </td>
                              );
                            })}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              )}

              {/* Primary Metric Visual Chart when >= 2 scenarios */}
              {chartSeries.length >= 2 && (
                <section className="rounded-xl border border-[#2A3140] bg-[#14171D] p-5 print-surface">
                  <h2 className="text-sm font-semibold text-[#F8FAFC] mb-4">
                    {evaluatedSelection[0].snapshot.headlineLabel} Comparison
                  </h2>
                  <div className="h-[250px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chartSeries} margin={{ top: 8, right: 20, left: 8, bottom: 0 }}>
                        <CartesianGrid stroke={CHART_COLORS.grid} strokeDasharray="3 3" />
                        <XAxis
                          dataKey="name"
                          tick={{ fill: CHART_COLORS.axis, fontSize: 11 }}
                          stroke={CHART_COLORS.grid}
                        />
                        <YAxis
                          tick={{ fill: CHART_COLORS.axis, fontSize: 11 }}
                          stroke={CHART_COLORS.grid}
                          width={72}
                          tickFormatter={(v) =>
                            headlineUnit === 'currency'
                              ? formatAxisCurrency(v, currency)
                              : headlineUnit === 'percent'
                              ? `${v}%`
                              : formatNumber(v, 0)
                          }
                        />
                        <Tooltip
                          formatter={(val) => {
                            const n = Number(val);
                            if (headlineUnit === 'currency') return formatCurrency(n, currency);
                            if (headlineUnit === 'percent') return `${n.toFixed(2)}%`;
                            return formatNumber(n, 2);
                          }}
                          contentStyle={CHART_TOOLTIP_STYLE}
                          itemStyle={{ color: '#F8FAFC' }}
                        />
                        <Bar dataKey="value" radius={[6, 6, 0, 0]} maxBarSize={76} isAnimationActive={false}>
                          {chartSeries.map((entry) => (
                            <Cell key={entry.fullName} fill={entry.color} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </section>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
};
