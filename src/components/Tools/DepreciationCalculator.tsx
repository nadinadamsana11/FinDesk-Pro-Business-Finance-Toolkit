import React, { useMemo, useState } from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { TOOL_BY_ID } from '../../data/tools';
import { calculateDepreciation } from '../../utils/financeMath';
import {
  CURRENCIES,
  formatAxisCurrency,
  formatCurrency,
  formatPercent,
  safeNumber,
  type CurrencyCode,
} from '../../utils/formatters';
import {
  CHART_COLORS,
  CHART_TOOLTIP_STYLE,
  KpiCard,
  NumberField,
  StepBreakdown,
  ToolHeader,
  ValidationNotice,
} from '../Common/SharedUI';

import type { ScenarioInputMap } from '../../types/scenarios';

interface DepreciationProps {
  currency: CurrencyCode;
  isFavorite: boolean;
  onToggleFavorite: () => void;
  initialInputs?: ScenarioInputMap;
  onSaveScenario?: (inputs: ScenarioInputMap) => void;
}

const DEFAULTS = {
  assetCost: '120000',
  salvageValue: '15000',
  usefulLifeYears: '6',
};

export const DepreciationCalculator: React.FC<DepreciationProps> = ({
  currency,
  isFavorite,
  onToggleFavorite,
  initialInputs,
  onSaveScenario,
}) => {
  const [assetCost, setAssetCost] = useState(String(initialInputs?.assetCost ?? DEFAULTS.assetCost));
  const [salvageValue, setSalvageValue] = useState(String(initialInputs?.salvageValue ?? DEFAULTS.salvageValue));
  const [usefulLife, setUsefulLife] = useState(String(initialInputs?.usefulLifeYears ?? DEFAULTS.usefulLifeYears));

  const sym = CURRENCIES[currency].symbol;

  const result = useMemo(
    () =>
      calculateDepreciation({
        assetCost: safeNumber(assetCost, 0),
        salvageValue: safeNumber(salvageValue, 0),
        usefulLifeYears: safeNumber(usefulLife, 0),
      }),
    [assetCost, salvageValue, usefulLife]
  );

  const chartData = useMemo(() => {
    if (!result.valid) return [];
    const cost = safeNumber(assetCost, 0);
    return [
      { year: 0, slBook: cost, ddbBook: cost, sydBook: cost },
      ...result.rows.map((r) => ({
        year: r.year,
        slBook: r.slBook,
        ddbBook: r.ddbBook,
        sydBook: r.sydBook,
      })),
    ];
  }, [result, assetCost]);

  const steps = useMemo(
    () => [
      {
        label: 'Depreciable Base',
        formula: 'Depreciable Base = Asset Cost − Salvage Value',
        calculation: `${formatCurrency(safeNumber(assetCost), currency)} − ${formatCurrency(safeNumber(salvageValue), currency)}`,
        result: formatCurrency(result.depreciableBase, currency),
      },
      {
        label: 'Straight-Line Annual Expense',
        formula: 'SL = (Cost − Salvage) ÷ Useful Life',
        calculation: `${formatCurrency(result.depreciableBase, currency)} ÷ ${Math.round(safeNumber(usefulLife))}`,
        result: `${formatCurrency(result.slAnnualExpense, currency)} / yr`,
      },
      {
        label: 'Double Declining Balance Rate',
        formula: 'DDB Rate = 2 ÷ Useful Life (capped at Salvage Value)',
        calculation: `2 ÷ ${Math.round(safeNumber(usefulLife))}`,
        result: `${formatPercent(result.ddbRatePct)} / yr`,
      },
      {
        label: 'Sum-of-the-Years’-Digits Denominator',
        formula: 'SYD Sum = n(n + 1) ÷ 2',
        calculation: `${Math.round(safeNumber(usefulLife))} × (${Math.round(safeNumber(usefulLife))} + 1) ÷ 2`,
        result: `${result.sydDenominator}`,
      },
    ],
    [assetCost, salvageValue, usefulLife, result, currency]
  );

  const handleCopy = () => {
    const lines = [
      'FinDesk Pro — Depreciation Comparison (SL / DDB / SYD)',
      `Asset Cost: ${formatCurrency(safeNumber(assetCost), currency)} | Salvage: ${formatCurrency(safeNumber(salvageValue), currency)} | Life: ${usefulLife} yrs`,
      ...result.rows.map(
        (r) =>
          `Y${r.year}: SL ${formatCurrency(r.slExpense, currency)} | DDB ${formatCurrency(r.ddbExpense, currency)} | SYD ${formatCurrency(r.sydExpense, currency)}`
      ),
    ];
    navigator.clipboard?.writeText(lines.join('\n')).catch(() => {});
  };

  return (
    <div className="space-y-6">
      <ToolHeader
        tool={TOOL_BY_ID.depreciation}
        isFavorite={isFavorite}
        onToggleFavorite={onToggleFavorite}
        onReset={() => {
          setAssetCost(DEFAULTS.assetCost);
          setSalvageValue(DEFAULTS.salvageValue);
          setUsefulLife(DEFAULTS.usefulLifeYears);
        }}
        onCopyResults={handleCopy}
        onPrint={() => window.print()}
        onSaveScenario={
          onSaveScenario
            ? () =>
                onSaveScenario({
                  assetCost,
                  salvageValue,
                  usefulLifeYears: usefulLife,
                })
            : undefined
        }
      />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <section className="xl:col-span-4 rounded-xl border border-[#2A3140] bg-[#14171D] p-5 space-y-5 print-surface">
          <h2 className="text-sm font-semibold text-[#F8FAFC]">Asset Details</h2>
          <NumberField id="dep-cost" label="Asset Initial Cost" value={assetCost} onChange={setAssetCost} prefix={sym} step={5000} />
          <NumberField id="dep-salvage" label="Estimated Salvage Value" value={salvageValue} onChange={setSalvageValue} prefix={sym} step={1000} />
          <NumberField
            id="dep-life"
            label="Useful Life"
            value={usefulLife}
            onChange={setUsefulLife}
            suffix="yrs"
            min={1}
            max={40}
            step={1}
            showSlider
            sliderMin={2}
            sliderMax={20}
            sliderStep={1}
          />
        </section>

        <div className="xl:col-span-8 space-y-6">
          {!result.valid ? (
            <ValidationNotice message={result.error ?? 'Invalid depreciation inputs.'} />
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <KpiCard
                  label="Depreciable Base"
                  value={formatCurrency(result.depreciableBase, currency)}
                  subtext="Total expense recognized"
                  accent="emerald"
                  prominent
                />
                <KpiCard
                  label="Straight-Line / Year"
                  value={formatCurrency(result.slAnnualExpense, currency)}
                  subtext="Uniform annual charge"
                />
                <KpiCard
                  label="Year 1 Accelerated"
                  value={formatCurrency(result.rows[0]?.ddbExpense ?? 0, currency)}
                  subtext={`DDB (${formatPercent(result.ddbRatePct, 1)}) · SYD ${formatCurrency(result.rows[0]?.sydExpense ?? 0, currency)}`}
                  accent="indigo"
                />
              </div>

              <section className="rounded-xl border border-[#2A3140] bg-[#14171D] p-5 print-surface">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                  <h2 className="text-sm font-semibold text-[#F8FAFC]">
                    Book Value Decay Comparison
                  </h2>
                  <div className="flex flex-wrap items-center gap-4 text-xs text-[#94A3B8]">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-0.5 bg-[#10B981]" />
                      Straight-Line
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-0.5 bg-[#6366F1]" />
                      Double Declining
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-0.5 bg-[#F59E0B]" />
                      Sum-of-Years’ Digits
                    </span>
                  </div>
                </div>
                <div className="h-[280px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartData} margin={{ top: 8, right: 16, left: 4, bottom: 0 }}>
                      <CartesianGrid stroke={CHART_COLORS.grid} strokeDasharray="3 3" />
                      <XAxis dataKey="year" tick={{ fill: CHART_COLORS.axis, fontSize: 11 }} tickFormatter={(v) => `Y${v}`} stroke={CHART_COLORS.grid} />
                      <YAxis tick={{ fill: CHART_COLORS.axis, fontSize: 11 }} tickFormatter={(v) => formatAxisCurrency(v, currency)} stroke={CHART_COLORS.grid} width={68} />
                      <Tooltip
                        formatter={(val, name) => [
                          formatCurrency(Number(val), currency),
                          name === 'slBook' ? 'Straight-Line' : name === 'ddbBook' ? 'Double Declining' : 'SYD',
                        ]}
                        labelFormatter={(y) => `End of Year ${y}`}
                        contentStyle={CHART_TOOLTIP_STYLE}
                      />
                      <Line type="monotone" dataKey="slBook" stroke={CHART_COLORS.emerald} strokeWidth={2.25} dot={{ r: 3 }} isAnimationActive={false} />
                      <Line type="monotone" dataKey="ddbBook" stroke={CHART_COLORS.indigo} strokeWidth={2.25} dot={{ r: 3 }} isAnimationActive={false} />
                      <Line type="monotone" dataKey="sydBook" stroke={CHART_COLORS.amber} strokeWidth={2.25} dot={{ r: 3 }} isAnimationActive={false} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </section>
            </>
          )}
        </div>
      </div>

      {result.valid && (
        <>
          <StepBreakdown steps={steps} />
          <section className="rounded-xl border border-[#2A3140] bg-[#14171D] overflow-hidden print-surface">
            <div className="px-5 py-3.5 border-b border-[#2A3140]">
              <h2 className="text-sm font-semibold text-[#F8FAFC]">
                Side-by-Side Depreciation Schedule
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="bg-[#1C212B] text-[#94A3B8]">
                  <tr>
                    <th className="px-4 py-3 font-medium">Year</th>
                    <th className="px-4 py-3 font-medium text-right">SL Expense</th>
                    <th className="px-4 py-3 font-medium text-right">SL Book Val.</th>
                    <th className="px-4 py-3 font-medium text-right">DDB Expense</th>
                    <th className="px-4 py-3 font-medium text-right">DDB Book Val.</th>
                    <th className="px-4 py-3 font-medium text-right">SYD Expense</th>
                    <th className="px-4 py-3 font-medium text-right">SYD Book Val.</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#2A3140]/70 font-mono tabular-nums">
                  {result.rows.map((r) => (
                    <tr key={r.year} className="hover:bg-[#1C212B]/40">
                      <td className="px-4 py-2.5 text-[#F8FAFC]">Year {r.year}</td>
                      <td className="px-4 py-2.5 text-right text-[#10B981]">{formatCurrency(r.slExpense, currency)}</td>
                      <td className="px-4 py-2.5 text-right text-[#94A3B8]">{formatCurrency(r.slBook, currency)}</td>
                      <td className="px-4 py-2.5 text-right text-[#818CF8]">{formatCurrency(r.ddbExpense, currency)}</td>
                      <td className="px-4 py-2.5 text-right text-[#94A3B8]">{formatCurrency(r.ddbBook, currency)}</td>
                      <td className="px-4 py-2.5 text-right text-amber-400">{formatCurrency(r.sydExpense, currency)}</td>
                      <td className="px-4 py-2.5 text-right text-[#94A3B8]">{formatCurrency(r.sydBook, currency)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
};
