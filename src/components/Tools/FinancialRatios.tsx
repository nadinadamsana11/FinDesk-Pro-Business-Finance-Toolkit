import React, { useMemo, useState } from 'react';
import { TOOL_BY_ID } from '../../data/tools';
import { calculateFinancialRatios } from '../../utils/financeMath';
import {
  CURRENCIES,
  formatCurrency,
  formatNumber,
  formatPercent,
  safeNumber,
  type CurrencyCode,
} from '../../utils/formatters';
import {
  KpiCard,
  NumberField,
  StatusBadge,
  StepBreakdown,
  ToolHeader,
} from '../Common/SharedUI';

import type { ScenarioInputMap } from '../../types/scenarios';

interface FinancialRatiosProps {
  currency: CurrencyCode;
  isFavorite: boolean;
  onToggleFavorite: () => void;
  initialInputs?: ScenarioInputMap;
  onSaveScenario?: (inputs: ScenarioInputMap) => void;
}

const DEFAULTS = {
  revenue: '1250000',
  cogs: '720000',
  operatingExpenses: '280000',
  interestExpense: '32000',
  netIncome: '165000',
  cash: '110000',
  accountsReceivable: '145000',
  inventory: '130000',
  otherCurrentAssets: '25000',
  totalAssets: '980000',
  currentLiabilities: '210000',
  accountsPayable: '95000',
  totalLiabilities: '410000',
  totalEquity: '570000',
};

const CATEGORIES = ['Liquidity', 'Profitability', 'Solvency', 'Efficiency'] as const;

export const FinancialRatios: React.FC<FinancialRatiosProps> = ({
  currency,
  isFavorite,
  onToggleFavorite,
  initialInputs,
  onSaveScenario,
}) => {
  const [inputs, setInputs] = useState(() => {
    if (!initialInputs) return DEFAULTS;
    const merged = { ...DEFAULTS };
    (Object.keys(DEFAULTS) as (keyof typeof DEFAULTS)[]).forEach((k) => {
      if (initialInputs[k] !== undefined) merged[k] = String(initialInputs[k]);
    });
    return merged;
  });
  const [filterCat, setFilterCat] = useState<(typeof CATEGORIES)[number] | 'All'>('All');
  const sym = CURRENCIES[currency].symbol;

  const setField = (key: keyof typeof DEFAULTS) => (value: string) => {
    setInputs((prev) => ({ ...prev, [key]: value }));
  };

  const result = useMemo(
    () =>
      calculateFinancialRatios({
        revenue: safeNumber(inputs.revenue, 0),
        cogs: safeNumber(inputs.cogs, 0),
        operatingExpenses: safeNumber(inputs.operatingExpenses, 0),
        interestExpense: safeNumber(inputs.interestExpense, 0),
        netIncome: safeNumber(inputs.netIncome, 0),
        cash: safeNumber(inputs.cash, 0),
        accountsReceivable: safeNumber(inputs.accountsReceivable, 0),
        inventory: safeNumber(inputs.inventory, 0),
        otherCurrentAssets: safeNumber(inputs.otherCurrentAssets, 0),
        totalAssets: safeNumber(inputs.totalAssets, 0),
        currentLiabilities: safeNumber(inputs.currentLiabilities, 0),
        accountsPayable: safeNumber(inputs.accountsPayable, 0),
        totalLiabilities: safeNumber(inputs.totalLiabilities, 0),
        totalEquity: safeNumber(inputs.totalEquity, 0),
      }),
    [inputs]
  );

  const visibleRatios =
    filterCat === 'All'
      ? result.ratios
      : result.ratios.filter((r) => r.category === filterCat);

  const steps = useMemo(
    () => [
      {
        label: 'Gross Profit & Operating Income (EBIT)',
        formula: 'Gross Profit = Revenue − COGS   |   EBIT = Gross Profit − OpEx',
        calculation: `GP = ${formatCurrency(safeNumber(inputs.revenue), currency)} − ${formatCurrency(safeNumber(inputs.cogs), currency)}`,
        result: `GP ${formatCurrency(result.grossProfit, currency)} · EBIT ${formatCurrency(result.ebit, currency)}`,
      },
      {
        label: 'Total Current Assets',
        formula: 'CA = Cash + Receivables + Inventory + Other Current Assets',
        calculation: `${formatCurrency(safeNumber(inputs.cash), currency)} + ${formatCurrency(safeNumber(inputs.accountsReceivable), currency)} + ${formatCurrency(safeNumber(inputs.inventory), currency)} + ${formatCurrency(safeNumber(inputs.otherCurrentAssets), currency)}`,
        result: formatCurrency(result.totalCurrentAssets, currency),
      },
      {
        label: 'Benchmark Health Summary',
        formula: 'Each ratio compared against standard corporate finance thresholds',
        calculation: `${result.summaryCounts.strong} Strong · ${result.summaryCounts.moderate} Moderate · ${result.summaryCounts.risky} Risky`,
        result: `${result.ratios.length} ratios evaluated`,
      },
    ],
    [inputs, result, currency]
  );

  const handleCopy = () => {
    const lines = [
      'FinDesk Pro — Comprehensive Financial Ratio Analysis',
      ...result.ratios.map((r) => {
        const valStr =
          r.value === null
            ? 'N/A'
            : r.unit === '%'
            ? formatPercent(r.value)
            : `${formatNumber(r.value, 2)}x`;
        return `${r.category} | ${r.name}: ${valStr} (${r.status})`;
      }),
    ];
    navigator.clipboard?.writeText(lines.join('\n')).catch(() => {});
  };

  return (
    <div className="space-y-6">
      <ToolHeader
        tool={TOOL_BY_ID['financial-ratios']}
        isFavorite={isFavorite}
        onToggleFavorite={onToggleFavorite}
        onReset={() => setInputs(DEFAULTS)}
        onCopyResults={handleCopy}
        onPrint={() => window.print()}
        onSaveScenario={onSaveScenario ? () => onSaveScenario({ ...inputs }) : undefined}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          label="Gross Profit"
          value={formatCurrency(result.grossProfit, currency)}
          subtext={`EBIT: ${formatCurrency(result.ebit, currency)}`}
          accent="emerald"
        />
        <KpiCard
          label="Total Current Assets"
          value={formatCurrency(result.totalCurrentAssets, currency)}
          subtext={`vs. CL: ${formatCurrency(safeNumber(inputs.currentLiabilities), currency)}`}
        />
        <KpiCard
          label="Strong Ratios"
          value={`${result.summaryCounts.strong} / ${result.ratios.length}`}
          subtext="Meeting healthy benchmarks"
          accent="emerald"
        />
        <KpiCard
          label="Watch / Risky"
          value={`${result.summaryCounts.moderate} Mod · ${result.summaryCounts.risky} Risk`}
          subtext="Review highlighted rows"
          accent={result.summaryCounts.risky > 0 ? 'rose' : 'indigo'}
        />
      </div>

      {/* Inputs: Income Statement & Balance Sheet */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="rounded-xl border border-[#2A3140] bg-[#14171D] p-5 space-y-4 print-surface">
          <h2 className="text-sm font-semibold text-[#F8FAFC]">Income Statement Inputs</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <NumberField id="fr-rev" label="Revenue (Sales)" value={inputs.revenue} onChange={setField('revenue')} prefix={sym} step={5000} />
            <NumberField id="fr-cogs" label="Cost of Goods Sold" value={inputs.cogs} onChange={setField('cogs')} prefix={sym} step={5000} />
            <NumberField id="fr-opex" label="Operating Expenses" value={inputs.operatingExpenses} onChange={setField('operatingExpenses')} prefix={sym} step={5000} />
            <NumberField id="fr-int" label="Interest Expense" value={inputs.interestExpense} onChange={setField('interestExpense')} prefix={sym} step={1000} />
            <NumberField id="fr-ni" label="Net Income" value={inputs.netIncome} onChange={setField('netIncome')} prefix={sym} step={5000} />
          </div>
        </section>

        <section className="rounded-xl border border-[#2A3140] bg-[#14171D] p-5 space-y-4 print-surface">
          <h2 className="text-sm font-semibold text-[#F8FAFC]">Balance Sheet Inputs</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <NumberField id="fr-cash" label="Cash & Equiv." value={inputs.cash} onChange={setField('cash')} prefix={sym} step={5000} />
            <NumberField id="fr-ar" label="Receivables" value={inputs.accountsReceivable} onChange={setField('accountsReceivable')} prefix={sym} step={5000} />
            <NumberField id="fr-inv" label="Inventory" value={inputs.inventory} onChange={setField('inventory')} prefix={sym} step={5000} />
            <NumberField id="fr-oca" label="Other Current" value={inputs.otherCurrentAssets} onChange={setField('otherCurrentAssets')} prefix={sym} step={2000} />
            <NumberField id="fr-ta" label="Total Assets" value={inputs.totalAssets} onChange={setField('totalAssets')} prefix={sym} step={10000} />
            <NumberField id="fr-cl" label="Current Liab." value={inputs.currentLiabilities} onChange={setField('currentLiabilities')} prefix={sym} step={5000} />
            <NumberField id="fr-ap" label="Accounts Payable" value={inputs.accountsPayable} onChange={setField('accountsPayable')} prefix={sym} step={5000} />
            <NumberField id="fr-tl" label="Total Liabilities" value={inputs.totalLiabilities} onChange={setField('totalLiabilities')} prefix={sym} step={10000} />
            <NumberField id="fr-eq" label="Total Equity" value={inputs.totalEquity} onChange={setField('totalEquity')} prefix={sym} step={10000} />
          </div>
        </section>
      </div>

      {/* Ratio Output Table */}
      <section className="rounded-xl border border-[#2A3140] bg-[#14171D] overflow-hidden print-surface">
        <div className="px-5 py-4 border-b border-[#2A3140] flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-semibold text-[#F8FAFC]">
            Calculated Financial Ratios & Benchmarks
          </h2>
          <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#0B0D10] border border-[#2A3140] no-print">
            {(['All', ...CATEGORIES] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setFilterCat(cat)}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  filterCat === cat
                    ? 'bg-[#1C212B] text-[#10B981]'
                    : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="bg-[#1C212B] text-[#94A3B8]">
              <tr>
                <th className="px-4 py-3 font-medium">Ratio</th>
                <th className="px-4 py-3 font-medium">Category</th>
                <th className="px-4 py-3 font-medium text-right">Value</th>
                <th className="px-4 py-3 font-medium">Health</th>
                <th className="px-4 py-3 font-medium">Benchmark</th>
                <th className="px-4 py-3 font-medium">Interpretation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2A3140]/70">
              {visibleRatios.map((r) => (
                <tr key={r.key} className="hover:bg-[#1C212B]/40">
                  <td className="px-4 py-3 font-medium text-[#F8FAFC] whitespace-nowrap">
                    {r.name}
                  </td>
                  <td className="px-4 py-3 text-[#94A3B8] whitespace-nowrap">
                    {r.category}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums font-semibold text-[#F8FAFC] whitespace-nowrap">
                    {r.value === null
                      ? 'N/A'
                      : r.unit === '%'
                      ? formatPercent(r.value)
                      : `${formatNumber(r.value, 2)}x`}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={r.status} />
                  </td>
                  <td className="px-4 py-3 font-mono text-[11px] text-[#94A3B8] whitespace-nowrap">
                    {r.benchmark}
                  </td>
                  <td className="px-4 py-3 text-[#94A3B8] min-w-[220px]">
                    {r.interpretation}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <StepBreakdown steps={steps} />
    </div>
  );
};
