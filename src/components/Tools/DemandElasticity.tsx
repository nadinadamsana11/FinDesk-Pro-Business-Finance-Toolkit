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
import { TOOL_BY_ID } from '../../data/tools';
import { calculateElasticity } from '../../utils/financeMath';
import {
  CURRENCIES,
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

interface DemandElasticityProps {
  currency: CurrencyCode;
  isFavorite: boolean;
  onToggleFavorite: () => void;
  initialInputs?: ScenarioInputMap;
  onSaveScenario?: (inputs: ScenarioInputMap) => void;
}

const DEFAULTS = {
  initialPrice: '20',
  newPrice: '24',
  initialQuantity: '500',
  newQuantity: '380',
};

export const DemandElasticity: React.FC<DemandElasticityProps> = ({
  currency,
  isFavorite,
  onToggleFavorite,
  initialInputs,
  onSaveScenario,
}) => {
  const [p1, setP1] = useState(String(initialInputs?.initialPrice ?? DEFAULTS.initialPrice));
  const [p2, setP2] = useState(String(initialInputs?.newPrice ?? DEFAULTS.newPrice));
  const [q1, setQ1] = useState(String(initialInputs?.initialQuantity ?? DEFAULTS.initialQuantity));
  const [q2, setQ2] = useState(String(initialInputs?.newQuantity ?? DEFAULTS.newQuantity));

  const sym = CURRENCIES[currency].symbol;

  const result = useMemo(
    () =>
      calculateElasticity({
        initialPrice: safeNumber(p1, 0),
        newPrice: safeNumber(p2, 0),
        initialQuantity: safeNumber(q1, 0),
        newQuantity: safeNumber(q2, 0),
      }),
    [p1, p2, q1, q2]
  );

  const revenueData = useMemo(
    () => [
      { label: 'Initial Revenue', value: result.initialRevenue, color: CHART_COLORS.indigo },
      { label: 'New Revenue', value: result.newRevenue, color: CHART_COLORS.emerald },
    ],
    [result]
  );

  const steps = useMemo(
    () => [
      {
        label: '% Change in Quantity (Midpoint)',
        formula: '%ΔQ = (Q₂ − Q₁) ÷ [(Q₂ + Q₁) / 2]',
        calculation: `(${safeNumber(q2)} − ${safeNumber(q1)}) ÷ ${((safeNumber(q1) + safeNumber(q2)) / 2).toFixed(2)}`,
        result: formatPercent(result.pctChangeQ, 2, true),
      },
      {
        label: '% Change in Price (Midpoint)',
        formula: '%ΔP = (P₂ − P₁) ÷ [(P₂ + P₁) / 2]',
        calculation: `(${safeNumber(p2)} − ${safeNumber(p1)}) ÷ ${((safeNumber(p1) + safeNumber(p2)) / 2).toFixed(2)}`,
        result: formatPercent(result.pctChangeP, 2, true),
      },
      {
        label: 'Price Elasticity of Demand (PED)',
        formula: 'PED = %ΔQ ÷ %ΔP',
        calculation: `${formatPercent(result.pctChangeQ, 2)} ÷ ${formatPercent(result.pctChangeP, 2)}`,
        result: Number.isFinite(result.ped) ? formatNumber(result.ped, 3) : '∞',
      },
      {
        label: 'Total Revenue Impact',
        formula: 'ΔTR = (P₂ × Q₂) − (P₁ × Q₁)',
        calculation: `${formatCurrency(result.newRevenue, currency)} − ${formatCurrency(result.initialRevenue, currency)}`,
        result: formatCurrency(result.revenueDelta, currency, { signed: true }),
      },
    ],
    [p1, p2, q1, q2, result, currency]
  );

  const handleCopy = () => {
    const text = [
      'FinDesk Pro — Price Elasticity of Demand (Midpoint)',
      `PED: ${Number.isFinite(result.ped) ? formatNumber(result.ped, 3) : '∞'} (|PED| = ${Number.isFinite(result.absPed) ? formatNumber(result.absPed, 3) : '∞'})`,
      `Classification: ${result.classification}`,
      `Initial Revenue: ${formatCurrency(result.initialRevenue, currency)}`,
      `New Revenue: ${formatCurrency(result.newRevenue, currency)}`,
      `Revenue Change: ${formatCurrency(result.revenueDelta, currency, { signed: true })} (${formatPercent(result.revenueDeltaPct, 2, true)})`,
    ].join('\n');
    navigator.clipboard?.writeText(text).catch(() => {});
  };

  const badgeTone =
    result.classification === 'Elastic' || result.classification === 'Perfectly Elastic'
      ? 'indigo'
      : result.classification === 'Unitary Elastic'
      ? 'amber'
      : 'emerald';

  return (
    <div className="space-y-6">
      <ToolHeader
        tool={TOOL_BY_ID['demand-elasticity']}
        isFavorite={isFavorite}
        onToggleFavorite={onToggleFavorite}
        onReset={() => {
          setP1(DEFAULTS.initialPrice);
          setP2(DEFAULTS.newPrice);
          setQ1(DEFAULTS.initialQuantity);
          setQ2(DEFAULTS.newQuantity);
        }}
        onCopyResults={handleCopy}
        onPrint={() => window.print()}
        onSaveScenario={
          onSaveScenario
            ? () =>
                onSaveScenario({
                  initialPrice: p1,
                  newPrice: p2,
                  initialQuantity: q1,
                  newQuantity: q2,
                })
            : undefined
        }
      />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <section className="xl:col-span-4 rounded-xl border border-[#2A3140] bg-[#14171D] p-5 space-y-5 print-surface">
          <h2 className="text-sm font-semibold text-[#F8FAFC]">Price & Quantity Observation</h2>
          <div className="grid grid-cols-2 gap-3">
            <NumberField id="ped-p1" label="Initial Price (P₁)" value={p1} onChange={setP1} prefix={sym} step={1} />
            <NumberField id="ped-p2" label="New Price (P₂)" value={p2} onChange={setP2} prefix={sym} step={1} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <NumberField id="ped-q1" label="Initial Qty (Q₁)" value={q1} onChange={setQ1} step={10} />
            <NumberField id="ped-q2" label="New Qty (Q₂)" value={q2} onChange={setQ2} step={10} />
          </div>
        </section>

        <div className="xl:col-span-8 space-y-6">
          {!result.valid ? (
            <ValidationNotice message={result.error ?? 'Invalid elasticity inputs.'} />
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#2A3140] bg-[#14171D] px-5 py-3.5 print-surface">
                <p className="text-xs sm:text-sm text-[#CBD5E1] max-w-xl">
                  {result.pricingInsight}
                </p>
                <StatusBadge status={result.classification} tone={badgeTone} />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <KpiCard
                  label="Elasticity (PED)"
                  value={Number.isFinite(result.ped) ? formatNumber(result.ped, 3) : '∞'}
                  subtext={`|PED| = ${Number.isFinite(result.absPed) ? formatNumber(result.absPed, 3) : '∞'}`}
                  accent="emerald"
                  prominent
                />
                <KpiCard label="% Change in Qty" value={formatPercent(result.pctChangeQ, 2, true)} subtext="Midpoint basis" />
                <KpiCard label="% Change in Price" value={formatPercent(result.pctChangeP, 2, true)} subtext="Midpoint basis" />
                <KpiCard
                  label="Revenue Change"
                  value={formatCurrency(result.revenueDelta, currency, { signed: true })}
                  subtext={formatPercent(result.revenueDeltaPct, 2, true)}
                  accent={result.revenueDelta >= 0 ? 'emerald' : 'rose'}
                />
              </div>

              <section className="rounded-xl border border-[#2A3140] bg-[#14171D] p-5 print-surface">
                <h2 className="text-sm font-semibold text-[#F8FAFC] mb-4">
                  Total Revenue Comparison (P × Q)
                </h2>
                <div className="h-[240px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={revenueData} margin={{ top: 8, right: 16, left: 4, bottom: 0 }}>
                      <CartesianGrid stroke={CHART_COLORS.grid} strokeDasharray="3 3" />
                      <XAxis dataKey="label" tick={{ fill: CHART_COLORS.axis, fontSize: 11 }} stroke={CHART_COLORS.grid} />
                      <YAxis tick={{ fill: CHART_COLORS.axis, fontSize: 11 }} tickFormatter={(v) => `${sym}${Math.round(v)}`} stroke={CHART_COLORS.grid} width={64} />
                      <Tooltip
                        formatter={(val) => formatCurrency(Number(val), currency)}
                        contentStyle={CHART_TOOLTIP_STYLE}
                        itemStyle={{ color: '#F8FAFC' }}
                      />
                      <Bar dataKey="value" radius={[6, 6, 0, 0]} maxBarSize={72} isAnimationActive={false}>
                        {revenueData.map((entry) => (
                          <Cell key={entry.label} fill={entry.color} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </section>
            </>
          )}
        </div>
      </div>

      {result.valid && <StepBreakdown steps={steps} />}
    </div>
  );
};
