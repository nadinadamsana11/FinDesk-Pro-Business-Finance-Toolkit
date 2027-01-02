import React, { useMemo, useState } from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceDot,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { TOOL_BY_ID } from '../../data/tools';
import { calculateBreakEven } from '../../utils/financeMath';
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
  StepBreakdown,
  ToolHeader,
  ValidationNotice,
} from '../Common/SharedUI';

import type { ScenarioInputMap } from '../../types/scenarios';

interface BreakEvenProps {
  currency: CurrencyCode;
  isFavorite: boolean;
  onToggleFavorite: () => void;
  initialInputs?: ScenarioInputMap;
  onSaveScenario?: (inputs: ScenarioInputMap) => void;
}

const DEFAULTS = {
  fixedCosts: '60000',
  variableCostPerUnit: '28',
  sellingPricePerUnit: '68',
  expectedUnits: '2200',
};

export const BreakEvenAnalyzer: React.FC<BreakEvenProps> = ({
  currency,
  isFavorite,
  onToggleFavorite,
  initialInputs,
  onSaveScenario,
}) => {
  const [fixedCosts, setFixedCosts] = useState(String(initialInputs?.fixedCosts ?? DEFAULTS.fixedCosts));
  const [variableCost, setVariableCost] = useState(String(initialInputs?.variableCostPerUnit ?? DEFAULTS.variableCostPerUnit));
  const [sellingPrice, setSellingPrice] = useState(String(initialInputs?.sellingPricePerUnit ?? DEFAULTS.sellingPricePerUnit));
  const [expectedUnits, setExpectedUnits] = useState(String(initialInputs?.expectedUnits ?? DEFAULTS.expectedUnits));

  const sym = CURRENCIES[currency].symbol;

  const result = useMemo(
    () =>
      calculateBreakEven({
        fixedCosts: safeNumber(fixedCosts, 0),
        variableCostPerUnit: safeNumber(variableCost, 0),
        sellingPricePerUnit: safeNumber(sellingPrice, 0),
        expectedUnits: safeNumber(expectedUnits, 0),
      }),
    [fixedCosts, variableCost, sellingPrice, expectedUnits]
  );

  const steps = useMemo(() => {
    const fc = safeNumber(fixedCosts, 0);
    const vc = safeNumber(variableCost, 0);
    const p = safeNumber(sellingPrice, 0);
    return [
      {
        label: 'Contribution Margin per Unit',
        formula: 'CM = Selling Price (P) − Variable Cost (VC)',
        calculation: `${formatCurrency(p, currency)} − ${formatCurrency(vc, currency)}`,
        result: formatCurrency(result.contributionMarginPerUnit, currency),
      },
      {
        label: 'Contribution Margin Ratio',
        formula: 'CMR = (CM ÷ P) × 100',
        calculation: `(${formatCurrency(result.contributionMarginPerUnit, currency)} ÷ ${formatCurrency(p, currency)}) × 100`,
        result: formatPercent(result.contributionMarginRatioPct),
      },
      {
        label: 'Break-Even Point in Units',
        formula: 'BEP(units) = Fixed Costs ÷ CM per Unit',
        calculation: `${formatCurrency(fc, currency)} ÷ ${formatCurrency(result.contributionMarginPerUnit, currency)}`,
        result: `${formatNumber(result.bepUnits, 1)} units`,
      },
      {
        label: 'Break-Even Point in Revenue',
        formula: 'BEP(revenue) = Fixed Costs ÷ CMR',
        calculation: `${formatCurrency(fc, currency)} ÷ ${(result.contributionMarginRatioPct / 100).toFixed(4)}`,
        result: formatCurrency(result.bepRevenue, currency),
      },
    ];
  }, [fixedCosts, variableCost, sellingPrice, result, currency]);

  const handleCopy = () => {
    const text = [
      'FinDesk Pro — Break-Even Point (BEP) Analysis',
      `Fixed Costs: ${formatCurrency(safeNumber(fixedCosts, 0), currency)}`,
      `Variable Cost / Unit: ${formatCurrency(safeNumber(variableCost, 0), currency)}`,
      `Selling Price / Unit: ${formatCurrency(safeNumber(sellingPrice, 0), currency)}`,
      `BEP (Units): ${formatNumber(result.bepUnits, 2)} units`,
      `BEP (Revenue): ${formatCurrency(result.bepRevenue, currency)}`,
      `Contribution Margin / Unit: ${formatCurrency(result.contributionMarginPerUnit, currency)}`,
      `Contribution Margin Ratio: ${formatPercent(result.contributionMarginRatioPct)}`,
    ].join('\n');
    navigator.clipboard?.writeText(text).catch(() => {});
  };

  return (
    <div className="space-y-6">
      <ToolHeader
        tool={TOOL_BY_ID['break-even']}
        isFavorite={isFavorite}
        onToggleFavorite={onToggleFavorite}
        onReset={() => {
          setFixedCosts(DEFAULTS.fixedCosts);
          setVariableCost(DEFAULTS.variableCostPerUnit);
          setSellingPrice(DEFAULTS.sellingPricePerUnit);
          setExpectedUnits(DEFAULTS.expectedUnits);
        }}
        onCopyResults={handleCopy}
        onPrint={() => window.print()}
        onSaveScenario={
          onSaveScenario
            ? () =>
                onSaveScenario({
                  fixedCosts,
                  variableCostPerUnit: variableCost,
                  sellingPricePerUnit: sellingPrice,
                  expectedUnits,
                })
            : undefined
        }
      />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <section className="xl:col-span-4 rounded-xl border border-[#2A3140] bg-[#14171D] p-5 space-y-5 print-surface">
          <h2 className="text-sm font-semibold text-[#F8FAFC]">Cost & Pricing Inputs</h2>
          <NumberField
            id="bep-fixed"
            label="Total Fixed Costs"
            value={fixedCosts}
            onChange={setFixedCosts}
            prefix={sym}
            min={0}
            step={1000}
            showSlider
            sliderMin={0}
            sliderMax={300000}
            sliderStep={2500}
          />
          <NumberField
            id="bep-vc"
            label="Variable Cost per Unit"
            value={variableCost}
            onChange={setVariableCost}
            prefix={sym}
            min={0}
            step={1}
          />
          <NumberField
            id="bep-price"
            label="Selling Price per Unit"
            value={sellingPrice}
            onChange={setSellingPrice}
            prefix={sym}
            min={0}
            step={1}
          />
          <NumberField
            id="bep-expected"
            label="Expected Sales Volume (Optional)"
            value={expectedUnits}
            onChange={setExpectedUnits}
            suffix="units"
            min={0}
            step={50}
            hint="For Margin of Safety"
          />
        </section>

        <div className="xl:col-span-8 space-y-6">
          {!result.valid ? (
            <ValidationNotice message={result.error ?? 'Invalid break-even inputs.'} />
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <KpiCard
                  label="Break-Even Units"
                  value={`${formatNumber(result.bepUnits, 0)}`}
                  subtext={`${formatNumber(result.bepUnits, 2)} exact units`}
                  accent="emerald"
                  prominent
                />
                <KpiCard
                  label="Break-Even Revenue"
                  value={formatCurrency(result.bepRevenue, currency)}
                  subtext="Sales needed to cover costs"
                  accent="indigo"
                />
                <KpiCard
                  label="Contribution Margin"
                  value={formatCurrency(result.contributionMarginPerUnit, currency)}
                  subtext={`${formatPercent(result.contributionMarginRatioPct)} CM ratio`}
                />
                <KpiCard
                  label="Profit at Expected Vol."
                  value={formatCurrency(result.profitAtExpected, currency, { signed: true })}
                  subtext={`MoS: ${formatPercent(result.marginOfSafetyPct, 1)}`}
                  accent={result.profitAtExpected >= 0 ? 'emerald' : 'rose'}
                />
              </div>

              <section className="rounded-xl border border-[#2A3140] bg-[#14171D] p-5 print-surface">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                  <h2 className="text-sm font-semibold text-[#F8FAFC]">
                    Break-Even Chart (Intersection at {formatNumber(result.bepUnits, 0)} units)
                  </h2>
                  <div className="flex flex-wrap items-center gap-4 text-xs text-[#94A3B8]">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-0.5 bg-[#10B981]" />
                      Total Revenue
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-0.5 bg-[#F43F5E]" />
                      Total Cost
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-0.5 bg-[#6366F1]" />
                      Fixed Cost
                    </span>
                  </div>
                </div>
                <div className="h-[300px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={result.chartData} margin={{ top: 12, right: 20, left: 4, bottom: 4 }}>
                      <CartesianGrid stroke={CHART_COLORS.grid} strokeDasharray="3 3" />
                      <XAxis
                        dataKey="units"
                        type="number"
                        domain={['dataMin', 'dataMax']}
                        tick={{ fill: CHART_COLORS.axis, fontSize: 11 }}
                        stroke={CHART_COLORS.grid}
                        tickFormatter={(v) => v.toLocaleString()}
                      />
                      <YAxis
                        tick={{ fill: CHART_COLORS.axis, fontSize: 11 }}
                        tickFormatter={(v) => formatAxisCurrency(v, currency)}
                        stroke={CHART_COLORS.grid}
                        width={68}
                      />
                      <Tooltip
                        formatter={(val, name) => [
                          formatCurrency(Number(val), currency),
                          name === 'totalRevenue'
                            ? 'Total Revenue'
                            : name === 'totalCost'
                            ? 'Total Cost'
                            : 'Fixed Cost',
                        ]}
                        labelFormatter={(u) => `${Number(u).toLocaleString()} units`}
                        contentStyle={CHART_TOOLTIP_STYLE}
                      />
                      <ReferenceLine
                        x={result.bepUnits}
                        stroke="#F59E0B"
                        strokeDasharray="4 4"
                      />
                      <Line
                        type="monotone"
                        dataKey="totalRevenue"
                        stroke={CHART_COLORS.emerald}
                        strokeWidth={2.5}
                        dot={false}
                        isAnimationActive={false}
                      />
                      <Line
                        type="monotone"
                        dataKey="totalCost"
                        stroke={CHART_COLORS.rose}
                        strokeWidth={2.5}
                        dot={false}
                        isAnimationActive={false}
                      />
                      <Line
                        type="monotone"
                        dataKey="fixedCost"
                        stroke={CHART_COLORS.indigo}
                        strokeWidth={1.75}
                        strokeDasharray="5 5"
                        dot={false}
                        isAnimationActive={false}
                      />
                      <ReferenceDot
                        x={result.bepUnits}
                        y={result.bepRevenue}
                        r={6}
                        fill="#F59E0B"
                        stroke="#0B0D10"
                        strokeWidth={2}
                      />
                    </LineChart>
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
