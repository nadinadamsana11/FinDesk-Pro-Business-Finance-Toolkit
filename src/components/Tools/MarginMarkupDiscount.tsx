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
import {
  calculateMarginMarkup,
  type MarginSolveMode,
} from '../../utils/financeMath';
import {
  CURRENCIES,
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

interface MarginMarkupProps {
  currency: CurrencyCode;
  isFavorite: boolean;
  onToggleFavorite: () => void;
  initialInputs?: ScenarioInputMap;
  onSaveScenario?: (inputs: ScenarioInputMap) => void;
}

const MODE_LABELS: { id: MarginSolveMode; label: string; aLabel: string; bLabel: string; bSuffix: string }[] = [
  { id: 'cost-price', label: 'Cost + Price', aLabel: 'Unit Cost', bLabel: 'Selling Price', bSuffix: '' },
  { id: 'cost-margin', label: 'Cost + Margin %', aLabel: 'Unit Cost', bLabel: 'Target Gross Margin', bSuffix: '%' },
  { id: 'cost-markup', label: 'Cost + Markup %', aLabel: 'Unit Cost', bLabel: 'Target Markup', bSuffix: '%' },
  { id: 'price-margin', label: 'Price + Margin %', aLabel: 'Selling Price', bLabel: 'Target Gross Margin', bSuffix: '%' },
];

export const MarginMarkupDiscount: React.FC<MarginMarkupProps> = ({
  currency,
  isFavorite,
  onToggleFavorite,
  initialInputs,
  onSaveScenario,
}) => {
  const [mode, setMode] = useState<MarginSolveMode>(() => {
    const m = initialInputs?.mode;
    return m === 'cost-margin' || m === 'cost-markup' || m === 'price-margin'
      ? m
      : 'cost-price';
  });
  const [inputA, setInputA] = useState(String(initialInputs?.inputA ?? '60'));
  const [inputB, setInputB] = useState(String(initialInputs?.inputB ?? '100'));
  const [discountPct, setDiscountPct] = useState(String(initialInputs?.discountPct ?? '15'));

  const sym = CURRENCIES[currency].symbol;
  const activeMode = MODE_LABELS.find((m) => m.id === mode)!;

  const result = useMemo(
    () =>
      calculateMarginMarkup(
        mode,
        safeNumber(inputA, 0),
        safeNumber(inputB, 0),
        safeNumber(discountPct, 0)
      ),
    [mode, inputA, inputB, discountPct]
  );

  const chartData = useMemo(
    () => [
      { name: 'Unit Cost', value: result.cost, color: CHART_COLORS.slate },
      { name: 'Regular Price', value: result.sellingPrice, color: CHART_COLORS.indigo },
      { name: 'Discounted Price', value: result.discountedPrice, color: CHART_COLORS.emerald },
      { name: 'Profit (Disc.)', value: Math.max(0, result.profitAfterDiscount), color: '#34D399' },
    ],
    [result]
  );

  const switchMode = (newMode: MarginSolveMode) => {
    setMode(newMode);
    if (newMode === 'cost-price') {
      setInputA('60');
      setInputB('100');
    } else if (newMode === 'cost-margin') {
      setInputA('60');
      setInputB('40');
    } else if (newMode === 'cost-markup') {
      setInputA('60');
      setInputB('66.67');
    } else {
      setInputA('100');
      setInputB('40');
    }
  };

  const steps = useMemo(
    () => [
      {
        label: 'Gross Profit per Unit',
        formula: 'Gross Profit = Selling Price − Cost',
        calculation: `${formatCurrency(result.sellingPrice, currency)} − ${formatCurrency(result.cost, currency)}`,
        result: formatCurrency(result.grossProfit, currency),
      },
      {
        label: 'Gross Margin Percentage',
        formula: 'Margin % = (Gross Profit ÷ Selling Price) × 100',
        calculation: `(${formatCurrency(result.grossProfit, currency)} ÷ ${formatCurrency(result.sellingPrice, currency)}) × 100`,
        result: formatPercent(result.marginPct),
      },
      {
        label: 'Markup Percentage',
        formula: 'Markup % = (Gross Profit ÷ Cost) × 100',
        calculation: `(${formatCurrency(result.grossProfit, currency)} ÷ ${formatCurrency(result.cost, currency)}) × 100`,
        result: formatPercent(result.markupPct),
      },
      {
        label: 'Profit After Promotional Discount',
        formula: 'Discounted Price = Price × (1 − d)   |   Net Profit = Disc. Price − Cost',
        calculation: `${formatCurrency(result.discountedPrice, currency)} − ${formatCurrency(result.cost, currency)}`,
        result: formatCurrency(result.profitAfterDiscount, currency),
      },
    ],
    [result, currency]
  );

  const handleCopy = () => {
    const text = [
      'FinDesk Pro — Profit Margin, Markup & Discount',
      `Cost: ${formatCurrency(result.cost, currency)}`,
      `Selling Price: ${formatCurrency(result.sellingPrice, currency)}`,
      `Gross Profit: ${formatCurrency(result.grossProfit, currency)}`,
      `Gross Margin: ${formatPercent(result.marginPct)}`,
      `Markup: ${formatPercent(result.markupPct)}`,
      `Discount (${formatPercent(result.discountPct)}): ${formatCurrency(result.discountedPrice, currency)}`,
      `Margin After Discount: ${formatPercent(result.marginAfterDiscountPct)}`,
    ].join('\n');
    navigator.clipboard?.writeText(text).catch(() => {});
  };

  return (
    <div className="space-y-6">
      <ToolHeader
        tool={TOOL_BY_ID['margin-markup']}
        isFavorite={isFavorite}
        onToggleFavorite={onToggleFavorite}
        onReset={() => {
          switchMode('cost-price');
          setDiscountPct('15');
        }}
        onCopyResults={handleCopy}
        onPrint={() => window.print()}
        onSaveScenario={
          onSaveScenario
            ? () => onSaveScenario({ mode, inputA, inputB, discountPct })
            : undefined
        }
      />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <section className="xl:col-span-4 rounded-xl border border-[#2A3140] bg-[#14171D] p-5 space-y-5 print-surface">
          <div className="space-y-2">
            <span className="text-xs font-medium text-[#CBD5E1] block">Conversion Mode</span>
            <div className="grid grid-cols-2 gap-1.5">
              {MODE_LABELS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => switchMode(item.id)}
                  className={`py-2 px-2.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                    mode === item.id
                      ? 'bg-[#10B981]/14 border-[#10B981]/40 text-[#10B981]'
                      : 'bg-[#0B0D10] border-[#2A3140] text-[#94A3B8] hover:text-[#F8FAFC]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <NumberField
            id="mm-a"
            label={activeMode.aLabel}
            value={inputA}
            onChange={setInputA}
            prefix={sym}
            min={0}
            step={1}
          />
          <NumberField
            id="mm-b"
            label={activeMode.bLabel}
            value={inputB}
            onChange={setInputB}
            prefix={activeMode.bSuffix ? undefined : sym}
            suffix={activeMode.bSuffix || undefined}
            min={0}
            step={1}
          />
          <NumberField
            id="mm-discount"
            label="Promotional Discount"
            value={discountPct}
            onChange={setDiscountPct}
            suffix="%"
            min={0}
            max={100}
            step={1}
            showSlider
            sliderMin={0}
            sliderMax={75}
            sliderStep={1}
          />
        </section>

        <div className="xl:col-span-8 space-y-6">
          {!result.valid ? (
            <ValidationNotice message={result.error ?? 'Invalid pricing inputs.'} />
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <KpiCard
                  label="Gross Margin %"
                  value={formatPercent(result.marginPct)}
                  subtext={`${formatCurrency(result.grossProfit, currency)} profit/unit`}
                  accent="emerald"
                  prominent
                />
                <KpiCard
                  label="Markup %"
                  value={formatPercent(result.markupPct)}
                  subtext="Profit relative to cost"
                  accent="indigo"
                />
                <KpiCard
                  label="Discounted Price"
                  value={formatCurrency(result.discountedPrice, currency)}
                  subtext={`Saves ${formatCurrency(result.discountAmount, currency)} (${formatPercent(result.discountPct, 0)})`}
                />
                <KpiCard
                  label="Margin After Discount"
                  value={formatPercent(result.marginAfterDiscountPct)}
                  subtext={`${formatCurrency(result.profitAfterDiscount, currency, { signed: true })} net/unit`}
                  accent={result.profitAfterDiscount >= 0 ? 'emerald' : 'rose'}
                />
              </div>

              <section className="rounded-xl border border-[#2A3140] bg-[#14171D] p-5 print-surface">
                <h2 className="text-sm font-semibold text-[#F8FAFC] mb-4">
                  Unit Cost vs. Pricing Structure
                </h2>
                <div className="h-[260px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData} margin={{ top: 8, right: 16, left: 4, bottom: 0 }}>
                      <CartesianGrid stroke={CHART_COLORS.grid} strokeDasharray="3 3" />
                      <XAxis dataKey="name" tick={{ fill: CHART_COLORS.axis, fontSize: 11 }} stroke={CHART_COLORS.grid} />
                      <YAxis
                        tick={{ fill: CHART_COLORS.axis, fontSize: 11 }}
                        tickFormatter={(v) => `${sym}${v}`}
                        stroke={CHART_COLORS.grid}
                        width={60}
                      />
                      <Tooltip
                        formatter={(val) => formatCurrency(Number(val), currency)}
                        contentStyle={CHART_TOOLTIP_STYLE}
                        itemStyle={{ color: '#F8FAFC' }}
                      />
                      <Bar dataKey="value" radius={[6, 6, 0, 0]} maxBarSize={64} isAnimationActive={false}>
                        {chartData.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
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
