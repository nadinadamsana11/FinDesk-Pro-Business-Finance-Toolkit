import React, { useMemo, useState } from 'react';
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Plus, Trash2 } from 'lucide-react';
import { TOOL_BY_ID } from '../../data/tools';
import { calculateNpvIrrPayback } from '../../utils/financeMath';
import {
  CURRENCIES,
  formatAxisCurrency,
  formatCurrency,
  formatNumber,
  formatPercent,
  safeNumber,
  type CurrencyCode,
} from '../../utils/formatters';
import {
  CHART_COLORS,
  CHART_TOOLTIP_STYLE,
  KpiCard,
  NumberField,
  StatusBadge,
  StepBreakdown,
  ToolHeader,
  ValidationNotice,
} from '../Common/SharedUI';

import type { ScenarioInputMap } from '../../types/scenarios';

interface NpvIrrPaybackProps {
  currency: CurrencyCode;
  isFavorite: boolean;
  onToggleFavorite: () => void;
  initialInputs?: ScenarioInputMap;
  onSaveScenario?: (inputs: ScenarioInputMap) => void;
}

const DEFAULT_RATE = '10';
const DEFAULT_FLOWS = ['-100000', '28000', '34000', '38000', '42000', '25000'];

export const NpvIrrPayback: React.FC<NpvIrrPaybackProps> = ({
  currency,
  isFavorite,
  onToggleFavorite,
  initialInputs,
  onSaveScenario,
}) => {
  const [discountRatePct, setDiscountRatePct] = useState(
    String(initialInputs?.discountRatePct ?? DEFAULT_RATE)
  );
  const [cashFlows, setCashFlows] = useState<string[]>(() => {
    const saved = initialInputs?.cashFlows;
    return Array.isArray(saved) && saved.length >= 2
      ? saved.map(String)
      : DEFAULT_FLOWS;
  });

  const sym = CURRENCIES[currency].symbol;
  const numericFlows = useMemo(
    () => cashFlows.map((c) => safeNumber(c, 0)),
    [cashFlows]
  );

  const result = useMemo(
    () => calculateNpvIrrPayback(numericFlows, safeNumber(discountRatePct, 0)),
    [numericFlows, discountRatePct]
  );

  const updateFlow = (index: number, value: string) => {
    setCashFlows((prev) => prev.map((item, i) => (i === index ? value : item)));
  };

  const addYear = () => {
    setCashFlows((prev) => [...prev, '20000']);
  };

  const removeYear = (index: number) => {
    if (cashFlows.length <= 2) return;
    setCashFlows((prev) => prev.filter((_, i) => i !== index));
  };

  const steps = useMemo(() => {
    const r = safeNumber(discountRatePct, 0);
    return [
      {
        label: 'Discount Each Cash Flow to Present Value',
        formula: 'PVₜ = CFₜ / (1 + r)ᵗ',
        calculation: result.rows
          .slice(0, 4)
          .map((row) => `Y${row.year}: ${formatCurrency(row.presentValue, currency)}`)
          .join(' · ') + (result.rows.length > 4 ? ` … (${result.rows.length} periods)` : ''),
        result: `ΣPV = ${formatCurrency(result.npv, currency)}`,
      },
      {
        label: 'Profitability Index (PI)',
        formula: 'PI = PV(Future Inflows) ÷ |Initial Investment|',
        calculation: `${formatCurrency(result.totalPvInflows, currency)} ÷ ${formatCurrency(result.initialOutlay, currency)}`,
        result:
          result.profitabilityIndex !== null
            ? `${formatNumber(result.profitabilityIndex, 3)}x`
            : 'N/A',
      },
      {
        label: 'Internal Rate of Return (IRR)',
        formula: 'Find IRR where Σ [ CFₜ / (1 + IRR)ᵗ ] = 0',
        calculation: `Solved iteratively vs. hurdle rate ${formatPercent(r)}`,
        result: result.irrPct !== null ? formatPercent(result.irrPct) : 'No real root',
      },
      {
        label: 'Capital Budgeting Decision Rule',
        formula: 'Accept if NPV > 0 (equivalently PI > 1.0 and IRR > r)',
        calculation: `NPV = ${formatCurrency(result.npv, currency)} at r = ${formatPercent(r)}`,
        result: result.recommendation,
      },
    ];
  }, [result, discountRatePct, currency]);

  const handleCopy = () => {
    const text = [
      'FinDesk Pro — NPV, IRR & Payback Analysis',
      `Discount Rate: ${formatPercent(safeNumber(discountRatePct, 0))}`,
      `Recommendation: ${result.recommendation}`,
      `NPV: ${formatCurrency(result.npv, currency)}`,
      `IRR: ${result.irrPct !== null ? formatPercent(result.irrPct) : 'N/A'}`,
      `Profitability Index: ${result.profitabilityIndex !== null ? formatNumber(result.profitabilityIndex, 3) + 'x' : 'N/A'}`,
      `Simple Payback: ${result.simplePaybackYears !== null ? formatNumber(result.simplePaybackYears, 2) + ' yrs' : 'Never'}`,
      `Discounted Payback: ${result.discountedPaybackYears !== null ? formatNumber(result.discountedPaybackYears, 2) + ' yrs' : 'Never'}`,
    ].join('\n');
    navigator.clipboard?.writeText(text).catch(() => {});
  };

  return (
    <div className="space-y-6">
      <ToolHeader
        tool={TOOL_BY_ID['npv-irr-payback']}
        isFavorite={isFavorite}
        onToggleFavorite={onToggleFavorite}
        onReset={() => {
          setDiscountRatePct(DEFAULT_RATE);
          setCashFlows(DEFAULT_FLOWS);
        }}
        onCopyResults={handleCopy}
        onPrint={() => window.print()}
        onSaveScenario={
          onSaveScenario
            ? () => onSaveScenario({ discountRatePct, cashFlows })
            : undefined
        }
      />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Dynamic Cash Flow Table */}
        <section className="xl:col-span-5 rounded-xl border border-[#2A3140] bg-[#14171D] p-5 space-y-5 print-surface">
          <NumberField
            id="npv-rate"
            label="Discount Rate / Cost of Capital (WACC)"
            value={discountRatePct}
            onChange={setDiscountRatePct}
            suffix="%"
            min={0}
            max={60}
            step={0.25}
            showSlider
            sliderMin={0}
            sliderMax={30}
            sliderStep={0.25}
          />

          <div className="pt-2 border-t border-[#2A3140] space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#F8FAFC]">
                Project Cash Flows
              </h2>
              <button
                type="button"
                onClick={addYear}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#10B981]/40 bg-[#10B981]/12 text-xs font-medium text-[#34D399] hover:bg-[#10B981]/20 transition-colors cursor-pointer no-print"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Year</span>
              </button>
            </div>

            <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
              {cashFlows.map((cf, idx) => (
                <div key={`cf-${idx}`} className="flex items-center gap-2">
                  <label
                    htmlFor={`cf-input-${idx}`}
                    className="w-16 text-xs font-mono text-[#94A3B8] shrink-0"
                  >
                    {idx === 0 ? 'Year 0' : `Year ${idx}`}
                  </label>
                  <div className="relative flex-1">
                    <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-mono text-[#64748B] pointer-events-none">
                      {sym}
                    </span>
                    <input
                      id={`cf-input-${idx}`}
                      type="number"
                      step={1000}
                      value={cf}
                      onChange={(e) => updateFlow(idx, e.target.value)}
                      className={`w-full rounded-lg border border-[#2A3140] bg-[#1C212B] py-1.5 pr-3 text-sm font-mono tabular-nums text-[#F8FAFC] focus:border-[#10B981] focus:outline-none ${
                        sym.length > 2 ? 'pl-10' : 'pl-7'
                      }`}
                    />
                  </div>
                  <button
                    type="button"
                    disabled={cashFlows.length <= 2 || idx === 0}
                    onClick={() => removeYear(idx)}
                    aria-label={`Remove Year ${idx} cash flow`}
                    className="p-2 rounded-lg text-[#94A3B8] hover:text-rose-400 hover:bg-[#1C212B] disabled:opacity-25 disabled:cursor-not-allowed transition-colors cursor-pointer no-print"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
            <p className="text-[11px] text-[#94A3B8]">
              Use negative values for initial investments or cash outflows (e.g. Year 0).
            </p>
          </div>
        </section>

        {/* Outputs & Chart */}
        <div className="xl:col-span-7 space-y-6">
          {!result.valid ? (
            <ValidationNotice message={result.error ?? 'Invalid cash flows.'} />
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#2A3140] bg-[#14171D] px-5 py-3.5 print-surface">
                <div className="text-sm font-medium text-[#CBD5E1]">
                  Decision Recommendation at {formatPercent(safeNumber(discountRatePct, 0))} discount rate
                </div>
                <StatusBadge status={result.recommendation} />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 2xl:grid-cols-3 gap-4">
                <KpiCard
                  label="Net Present Value (NPV)"
                  value={formatCurrency(result.npv, currency, { signed: true })}
                  subtext={result.npv >= 0 ? 'Adds shareholder value' : 'Destroys value at hurdle rate'}
                  accent={result.npv >= 0 ? 'emerald' : 'rose'}
                />
                <KpiCard
                  label="Internal Rate of Return"
                  value={result.irrPct !== null ? formatPercent(result.irrPct) : 'N/A'}
                  subtext="Rate where NPV equals zero"
                  accent="indigo"
                />
                <KpiCard
                  label="Profitability Index (PI)"
                  value={
                    result.profitabilityIndex !== null
                      ? `${formatNumber(result.profitabilityIndex, 3)}x`
                      : 'N/A'
                  }
                  subtext="PV inflows per unit outlay"
                />
                <KpiCard
                  label="Simple Payback"
                  value={
                    result.simplePaybackYears !== null
                      ? `${formatNumber(result.simplePaybackYears, 2)} yrs`
                      : 'Not recovered'
                  }
                  subtext="Undiscounted recovery time"
                />
                <KpiCard
                  label="Discounted Payback"
                  value={
                    result.discountedPaybackYears !== null
                      ? `${formatNumber(result.discountedPaybackYears, 2)} yrs`
                      : 'Not recovered'
                  }
                  subtext="Time-value-adjusted recovery"
                />
                <KpiCard
                  label="Total Undiscounted Inflows"
                  value={formatCurrency(result.totalInflows, currency)}
                  subtext={`Across ${cashFlows.length - 1} inflow years`}
                />
              </div>

              <section className="rounded-xl border border-[#2A3140] bg-[#14171D] p-5 print-surface">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                  <h2 className="text-sm font-semibold text-[#F8FAFC]">
                    Cash Flows vs. Cumulative Discounted PV
                  </h2>
                  <div className="flex items-center gap-4 text-xs text-[#94A3B8]">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-sm bg-[#6366F1]" />
                      Cash Flow
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-sm bg-[#10B981]" />
                      Cumulative PV
                    </span>
                  </div>
                </div>
                <div className="h-[260px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart data={result.rows} margin={{ top: 8, right: 12, left: 4, bottom: 0 }}>
                      <CartesianGrid stroke={CHART_COLORS.grid} strokeDasharray="3 3" />
                      <XAxis
                        dataKey="year"
                        tick={{ fill: CHART_COLORS.axis, fontSize: 11 }}
                        tickFormatter={(v) => `Y${v}`}
                        stroke={CHART_COLORS.grid}
                      />
                      <YAxis
                        tick={{ fill: CHART_COLORS.axis, fontSize: 11 }}
                        tickFormatter={(v) => formatAxisCurrency(v, currency)}
                        stroke={CHART_COLORS.grid}
                        width={68}
                      />
                      <ReferenceLine y={0} stroke="#475569" />
                      <Tooltip
                        formatter={(val, name) => [
                          formatCurrency(Number(val), currency),
                          name === 'cashFlow' ? 'Cash Flow' : 'Cumulative PV',
                        ]}
                        labelFormatter={(label) => `Year ${label}`}
                        contentStyle={CHART_TOOLTIP_STYLE}
                      />
                      <Bar dataKey="cashFlow" fill={CHART_COLORS.indigo} radius={[4, 4, 0, 0]} isAnimationActive={false} />
                      <Line
                        type="monotone"
                        dataKey="cumulativePV"
                        stroke={CHART_COLORS.emerald}
                        strokeWidth={2.5}
                        dot={{ r: 3.5, fill: CHART_COLORS.emerald }}
                        isAnimationActive={false}
                      />
                    </ComposedChart>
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
                Discounted Cash Flow Schedule
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="bg-[#1C212B] text-[#94A3B8]">
                  <tr>
                    <th className="px-4 py-3 font-medium">Year</th>
                    <th className="px-4 py-3 font-medium text-right">Cash Flow</th>
                    <th className="px-4 py-3 font-medium text-right">Discount Factor</th>
                    <th className="px-4 py-3 font-medium text-right">Present Value</th>
                    <th className="px-4 py-3 font-medium text-right">Cumulative CF</th>
                    <th className="px-4 py-3 font-medium text-right">Cumulative PV</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#2A3140]/70 font-mono tabular-nums">
                  {result.rows.map((row) => (
                    <tr key={row.year} className="hover:bg-[#1C212B]/45">
                      <td className="px-4 py-2.5 text-[#F8FAFC]">Year {row.year}</td>
                      <td className={`px-4 py-2.5 text-right ${row.cashFlow < 0 ? 'text-rose-400' : 'text-[#CBD5E1]'}`}>
                        {formatCurrency(row.cashFlow, currency)}
                      </td>
                      <td className="px-4 py-2.5 text-right text-[#94A3B8]">
                        {formatNumber(row.discountFactor, 4)}
                      </td>
                      <td className={`px-4 py-2.5 text-right ${row.presentValue < 0 ? 'text-rose-400' : 'text-[#10B981]'}`}>
                        {formatCurrency(row.presentValue, currency)}
                      </td>
                      <td className="px-4 py-2.5 text-right text-[#94A3B8]">
                        {formatCurrency(row.cumulativeCF, currency)}
                      </td>
                      <td className={`px-4 py-2.5 text-right ${row.cumulativePV < 0 ? 'text-rose-300' : 'text-[#F8FAFC]'}`}>
                        {formatCurrency(row.cumulativePV, currency)}
                      </td>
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
