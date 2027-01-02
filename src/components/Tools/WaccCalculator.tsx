import React, { useMemo, useState } from 'react';
import {
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import { TOOL_BY_ID } from '../../data/tools';
import { calculateWacc } from '../../utils/financeMath';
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

interface WaccProps {
  currency: CurrencyCode;
  isFavorite: boolean;
  onToggleFavorite: () => void;
  initialInputs?: ScenarioInputMap;
  onSaveScenario?: (inputs: ScenarioInputMap) => void;
}

const DEFAULTS = {
  riskFreeRatePct: '4.2',
  beta: '1.15',
  equityRiskPremiumPct: '5.5',
  costOfDebtPct: '6.0',
  taxRatePct: '25',
  equityValue: '6500000',
  debtValue: '3500000',
};

export const WaccCalculator: React.FC<WaccProps> = ({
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
  const sym = CURRENCIES[currency].symbol;
  const setField = (k: keyof typeof DEFAULTS) => (v: string) =>
    setInputs((prev) => ({ ...prev, [k]: v }));

  const result = useMemo(
    () =>
      calculateWacc({
        riskFreeRatePct: safeNumber(inputs.riskFreeRatePct, 0),
        beta: safeNumber(inputs.beta, 0),
        equityRiskPremiumPct: safeNumber(inputs.equityRiskPremiumPct, 0),
        costOfDebtPct: safeNumber(inputs.costOfDebtPct, 0),
        taxRatePct: safeNumber(inputs.taxRatePct, 0),
        equityValue: safeNumber(inputs.equityValue, 0),
        debtValue: safeNumber(inputs.debtValue, 0),
      }),
    [inputs]
  );

  const pieData = useMemo(
    () => [
      { name: 'Equity (E)', value: safeNumber(inputs.equityValue, 0), color: CHART_COLORS.emerald },
      { name: 'Debt (D)', value: safeNumber(inputs.debtValue, 0), color: CHART_COLORS.indigo },
    ],
    [inputs.equityValue, inputs.debtValue]
  );

  const steps = useMemo(
    () => [
      {
        label: 'Cost of Equity via CAPM',
        formula: 'Kₑ = R𝒻 + β × ERP',
        calculation: `${safeNumber(inputs.riskFreeRatePct)}% + (${safeNumber(inputs.beta)} × ${safeNumber(inputs.equityRiskPremiumPct)}%)`,
        result: formatPercent(result.costOfEquityPct),
      },
      {
        label: 'After-Tax Cost of Debt',
        formula: 'Kᵈ(after-tax) = Kᵈ × (1 − T)',
        calculation: `${safeNumber(inputs.costOfDebtPct)}% × (1 − ${(safeNumber(inputs.taxRatePct) / 100).toFixed(2)})`,
        result: formatPercent(result.afterTaxCostOfDebtPct),
      },
      {
        label: 'Capital Structure Weights',
        formula: 'Wₑ = E / (E + D)   |   Wᵈ = D / (E + D)',
        calculation: `Total Capital V = ${formatCurrency(result.totalCapital, currency)}`,
        result: `E ${formatPercent(result.equityWeightPct, 1)} · D ${formatPercent(result.debtWeightPct, 1)}`,
      },
      {
        label: 'Weighted Average Cost of Capital (WACC)',
        formula: 'WACC = (Wₑ × Kₑ) + (Wᵈ × Kᵈ(after-tax))',
        calculation: `${formatPercent(result.equityContributionPct)} + ${formatPercent(result.debtContributionPct)}`,
        result: formatPercent(result.waccPct),
      },
    ],
    [inputs, result, currency]
  );

  const handleCopy = () => {
    const text = [
      'FinDesk Pro — WACC & CAPM Analysis',
      `Cost of Equity (CAPM): ${formatPercent(result.costOfEquityPct)}`,
      `After-Tax Cost of Debt: ${formatPercent(result.afterTaxCostOfDebtPct)}`,
      `Capital Weights: Equity ${formatPercent(result.equityWeightPct, 1)} / Debt ${formatPercent(result.debtWeightPct, 1)}`,
      `Final WACC: ${formatPercent(result.waccPct)}`,
    ].join('\n');
    navigator.clipboard?.writeText(text).catch(() => {});
  };

  return (
    <div className="space-y-6">
      <ToolHeader
        tool={TOOL_BY_ID.wacc}
        isFavorite={isFavorite}
        onToggleFavorite={onToggleFavorite}
        onReset={() => setInputs(DEFAULTS)}
        onCopyResults={handleCopy}
        onPrint={() => window.print()}
        onSaveScenario={onSaveScenario ? () => onSaveScenario({ ...inputs }) : undefined}
      />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <section className="xl:col-span-5 rounded-xl border border-[#2A3140] bg-[#14171D] p-5 space-y-5 print-surface">
          <div className="space-y-4">
            <h2 className="text-sm font-semibold text-[#F8FAFC]">Cost of Equity (CAPM)</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <NumberField id="wacc-rf" label="Risk-Free Rate (R𝒻)" value={inputs.riskFreeRatePct} onChange={setField('riskFreeRatePct')} suffix="%" step={0.1} />
              <NumberField id="wacc-erp" label="Equity Risk Premium" value={inputs.equityRiskPremiumPct} onChange={setField('equityRiskPremiumPct')} suffix="%" step={0.1} />
            </div>
            <NumberField
              id="wacc-beta"
              label="Equity Beta (β)"
              value={inputs.beta}
              onChange={setField('beta')}
              min={0}
              max={4}
              step={0.05}
              showSlider
              sliderMin={0.1}
              sliderMax={2.5}
              sliderStep={0.05}
              hint="Market risk = 1.00"
            />
          </div>

          <div className="pt-4 border-t border-[#2A3140] space-y-4">
            <h2 className="text-sm font-semibold text-[#F8FAFC]">Cost of Debt & Tax Shield</h2>
            <div className="grid grid-cols-2 gap-4">
              <NumberField id="wacc-kd" label="Pre-Tax Cost of Debt" value={inputs.costOfDebtPct} onChange={setField('costOfDebtPct')} suffix="%" step={0.1} />
              <NumberField id="wacc-tax" label="Corporate Tax Rate" value={inputs.taxRatePct} onChange={setField('taxRatePct')} suffix="%" min={0} max={100} step={1} />
            </div>
          </div>

          <div className="pt-4 border-t border-[#2A3140] space-y-4">
            <h2 className="text-sm font-semibold text-[#F8FAFC]">Capital Structure (Market Values)</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <NumberField id="wacc-eq" label="Market Value of Equity" value={inputs.equityValue} onChange={setField('equityValue')} prefix={sym} step={100000} />
              <NumberField id="wacc-debt" label="Market Value of Debt" value={inputs.debtValue} onChange={setField('debtValue')} prefix={sym} step={100000} />
            </div>
          </div>
        </section>

        <div className="xl:col-span-7 space-y-6">
          {!result.valid ? (
            <ValidationNotice message={result.error ?? 'Invalid WACC inputs.'} />
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <KpiCard
                  label="Blended WACC"
                  value={formatPercent(result.waccPct)}
                  subtext="Minimum required return hurdle"
                  accent="emerald"
                  prominent
                />
                <KpiCard
                  label="Cost of Equity (Kₑ)"
                  value={formatPercent(result.costOfEquityPct)}
                  subtext={`Weight: ${formatPercent(result.equityWeightPct, 1)}`}
                />
                <KpiCard
                  label="After-Tax Debt (Kᵈ)"
                  value={formatPercent(result.afterTaxCostOfDebtPct)}
                  subtext={`Weight: ${formatPercent(result.debtWeightPct, 1)}`}
                  accent="indigo"
                />
              </div>

              <section className="rounded-xl border border-[#2A3140] bg-[#14171D] p-5 print-surface">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                  <h2 className="text-sm font-semibold text-[#F8FAFC]">
                    Capital Structure Weights
                  </h2>
                  <div className="flex items-center gap-4 text-xs text-[#94A3B8]">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-sm bg-[#10B981]" />
                      Equity {formatPercent(result.equityWeightPct, 1)}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-sm bg-[#6366F1]" />
                      Debt {formatPercent(result.debtWeightPct, 1)}
                    </span>
                  </div>
                </div>
                <div className="h-[250px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={pieData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={65}
                        outerRadius={98}
                        paddingAngle={2}
                        stroke="none"
                        isAnimationActive={false}
                      >
                        {pieData.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(val) => formatCurrency(Number(val), currency)}
                        contentStyle={CHART_TOOLTIP_STYLE}
                        itemStyle={{ color: '#F8FAFC' }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                <div className="mt-4 pt-4 border-t border-[#2A3140] grid grid-cols-2 gap-4 text-xs">
                  <div>
                    <div className="text-[#94A3B8]">Equity Contribution to WACC</div>
                    <div className="font-mono tabular-nums text-sm font-semibold text-[#10B981] mt-0.5">
                      {formatPercent(result.equityContributionPct)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[#94A3B8]">Debt Contribution to WACC</div>
                    <div className="font-mono tabular-nums text-sm font-semibold text-[#818CF8] mt-0.5">
                      {formatPercent(result.debtContributionPct)}
                    </div>
                  </div>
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
