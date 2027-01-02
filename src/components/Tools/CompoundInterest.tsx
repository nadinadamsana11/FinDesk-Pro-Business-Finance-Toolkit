import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { TOOL_BY_ID } from '../../data/tools';
import {
  COMPOUND_FREQUENCY_MAP,
  calculateCompoundInterest,
  type CompoundFrequency,
} from '../../utils/financeMath';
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

interface CompoundInterestProps {
  currency: CurrencyCode;
  isFavorite: boolean;
  onToggleFavorite: () => void;
  initialInputs?: ScenarioInputMap;
  onSaveScenario?: (inputs: ScenarioInputMap) => void;
}

const DEFAULTS = {
  mode: 'FV' as 'FV' | 'PV',
  initialAmount: '15000',
  periodicContribution: '300',
  annualRatePct: '8.5',
  years: '15',
  frequency: 'monthly' as CompoundFrequency,
};

export const CompoundInterest: React.FC<CompoundInterestProps> = ({
  currency,
  isFavorite,
  onToggleFavorite,
  initialInputs,
  onSaveScenario,
}) => {
  const [mode, setMode] = useState<'FV' | 'PV'>(() =>
    initialInputs?.mode === 'PV' ? 'PV' : DEFAULTS.mode
  );
  const [initialAmount, setInitialAmount] = useState(String(initialInputs?.initialAmount ?? DEFAULTS.initialAmount));
  const [periodicContribution, setPeriodicContribution] = useState(
    String(initialInputs?.periodicContribution ?? DEFAULTS.periodicContribution)
  );
  const [annualRatePct, setAnnualRatePct] = useState(String(initialInputs?.annualRatePct ?? DEFAULTS.annualRatePct));
  const [years, setYears] = useState(String(initialInputs?.years ?? DEFAULTS.years));
  const [frequency, setFrequency] = useState<CompoundFrequency>(() => {
    const f = String(initialInputs?.frequency ?? '');
    return f in COMPOUND_FREQUENCY_MAP ? (f as CompoundFrequency) : DEFAULTS.frequency;
  });

  const sym = CURRENCIES[currency].symbol;

  const result = useMemo(
    () =>
      calculateCompoundInterest({
        mode,
        initialAmount: safeNumber(initialAmount, 0),
        periodicContribution: safeNumber(periodicContribution, 0),
        annualRatePct: safeNumber(annualRatePct, 0),
        years: safeNumber(years, 0),
        frequency,
      }),
    [mode, initialAmount, periodicContribution, annualRatePct, years, frequency]
  );

  const steps = useMemo(() => {
    const m = result.periodsPerYear;
    const r = safeNumber(annualRatePct, 0) / 100;
    const t = safeNumber(years, 0);
    const totalN = t * m;
    const periodRate = r / m;
    return [
      {
        label: 'Periodic Interest Rate & Total Periods',
        formula: 'i = r / m   |   n = m × t',
        calculation: `i = ${r.toFixed(4)} / ${m} = ${(periodRate * 100).toFixed(4)}%   |   n = ${m} × ${t} = ${totalN}`,
        result: `${totalN} periods`,
      },
      {
        label: 'Effective Annual Rate (EAR)',
        formula: 'EAR = (1 + r / m)ᵐ − 1',
        calculation: `(1 + ${periodRate.toFixed(5)})^${m} − 1`,
        result: formatPercent(result.effectiveAnnualRatePct),
      },
      {
        label: mode === 'FV' ? 'Total Future Value (Lump Sum + Annuity)' : 'Required Present Value Lump Sum',
        formula:
          mode === 'FV'
            ? 'FV = PV(1 + i)ⁿ + PMT × [((1 + i)ⁿ − 1) / i]'
            : 'PV = [Target FV − PMT × (((1 + i)ⁿ − 1) / i)] / (1 + i)ⁿ',
        calculation:
          mode === 'FV'
            ? `PV ${formatCurrency(result.presentValue, currency)} + PMT ${formatCurrency(safeNumber(periodicContribution, 0), currency)} × ${totalN} periods`
            : `Target ${formatCurrency(result.futureValue, currency)} discounted across ${totalN} periods`,
        result: formatCurrency(mode === 'FV' ? result.futureValue : result.presentValue, currency),
      },
      {
        label: 'Cumulative Compound Interest Earned',
        formula: 'Interest = FV − Total Contributions',
        calculation: `${formatCurrency(result.futureValue, currency)} − ${formatCurrency(result.totalContributions, currency)}`,
        result: formatCurrency(result.totalInterest, currency),
      },
    ];
  }, [result, annualRatePct, years, mode, periodicContribution, currency]);

  const handleCopy = () => {
    const text = [
      `FinDesk Pro — Compound Interest (${mode} Mode)`,
      `Compounding: ${COMPOUND_FREQUENCY_MAP[frequency].label}`,
      `Future Value (FV): ${formatCurrency(result.futureValue, currency)}`,
      `Present Value (PV): ${formatCurrency(result.presentValue, currency)}`,
      `Total Contributions: ${formatCurrency(result.totalContributions, currency)}`,
      `Total Interest Earned: ${formatCurrency(result.totalInterest, currency)}`,
      `Effective Annual Rate (EAR): ${formatPercent(result.effectiveAnnualRatePct)}`,
    ].join('\n');
    navigator.clipboard?.writeText(text).catch(() => {});
  };

  return (
    <div className="space-y-6">
      <ToolHeader
        tool={TOOL_BY_ID['compound-interest']}
        isFavorite={isFavorite}
        onToggleFavorite={onToggleFavorite}
        onReset={() => {
          setMode(DEFAULTS.mode);
          setInitialAmount(DEFAULTS.initialAmount);
          setPeriodicContribution(DEFAULTS.periodicContribution);
          setAnnualRatePct(DEFAULTS.annualRatePct);
          setYears(DEFAULTS.years);
          setFrequency(DEFAULTS.frequency);
        }}
        onCopyResults={handleCopy}
        onPrint={() => window.print()}
        onSaveScenario={
          onSaveScenario
            ? () =>
                onSaveScenario({
                  mode,
                  initialAmount,
                  periodicContribution,
                  annualRatePct,
                  years,
                  frequency,
                })
            : undefined
        }
      />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <section className="xl:col-span-4 rounded-xl border border-[#2A3140] bg-[#14171D] p-5 space-y-5 print-surface">
          <div className="space-y-2">
            <span className="text-xs font-medium text-[#CBD5E1] block">Solve Mode</span>
            <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[#0B0D10] border border-[#2A3140]">
              <button
                type="button"
                onClick={() => {
                  setMode('FV');
                  setInitialAmount('15000');
                }}
                className={`py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  mode === 'FV'
                    ? 'bg-[#1C212B] text-[#10B981]'
                    : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                }`}
              >
                Future Value (FV)
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('PV');
                  setInitialAmount('150000');
                }}
                className={`py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  mode === 'PV'
                    ? 'bg-[#1C212B] text-[#10B981]'
                    : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                }`}
              >
                Present Value (PV)
              </button>
            </div>
          </div>

          <NumberField
            id="ci-initial"
            label={mode === 'FV' ? 'Initial Lump Sum (PV)' : 'Target Future Value (FV)'}
            value={initialAmount}
            onChange={setInitialAmount}
            prefix={sym}
            min={0}
            step={500}
            showSlider
            sliderMin={0}
            sliderMax={mode === 'FV' ? 200000 : 500000}
            sliderStep={1000}
          />

          <NumberField
            id="ci-pmt"
            label="Contribution per Compounding Period"
            value={periodicContribution}
            onChange={setPeriodicContribution}
            prefix={sym}
            min={0}
            step={50}
            hint={`${result.periodsPerYear}/yr`}
          />

          <NumberField
            id="ci-rate"
            label="Nominal Annual Interest Rate"
            value={annualRatePct}
            onChange={setAnnualRatePct}
            suffix="%"
            min={0}
            max={40}
            step={0.1}
            showSlider
            sliderMin={0}
            sliderMax={25}
            sliderStep={0.1}
          />

          <NumberField
            id="ci-years"
            label="Time Horizon"
            value={years}
            onChange={setYears}
            suffix="yrs"
            min={1}
            max={60}
            step={1}
            showSlider
            sliderMin={1}
            sliderMax={40}
            sliderStep={1}
          />

          <div className="space-y-2">
            <label htmlFor="ci-freq" className="text-xs font-medium text-[#CBD5E1] block">
              Compounding Frequency
            </label>
            <select
              id="ci-freq"
              value={frequency}
              onChange={(e) => setFrequency(e.target.value as CompoundFrequency)}
              className="w-full rounded-lg border border-[#2A3140] bg-[#1C212B] px-3 py-2 text-sm text-[#F8FAFC] focus:border-[#10B981] focus:outline-none cursor-pointer"
            >
              {(Object.keys(COMPOUND_FREQUENCY_MAP) as CompoundFrequency[]).map((key) => (
                <option key={key} value={key} className="bg-[#14171D]">
                  {COMPOUND_FREQUENCY_MAP[key].label}
                </option>
              ))}
            </select>
          </div>
        </section>

        <div className="xl:col-span-8 space-y-6">
          {!result.valid ? (
            <ValidationNotice message={result.error ?? 'Invalid inputs.'} />
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <KpiCard
                  label={mode === 'FV' ? 'Future Value' : 'Required PV Today'}
                  value={formatCurrency(
                    mode === 'FV' ? result.futureValue : result.presentValue,
                    currency
                  )}
                  subtext={mode === 'FV' ? 'Projected ending balance' : 'To hit target FV'}
                  accent="emerald"
                  prominent
                />
                <KpiCard
                  label="Total Contributions"
                  value={formatCurrency(result.totalContributions, currency)}
                  subtext="Initial + periodic deposits"
                />
                <KpiCard
                  label="Compound Interest"
                  value={formatCurrency(result.totalInterest, currency)}
                  subtext="Growth earned on interest"
                  accent="indigo"
                />
                <KpiCard
                  label="Effective Annual Rate"
                  value={formatPercent(result.effectiveAnnualRatePct)}
                  subtext={`${result.periodsPerYear}× compounding/yr`}
                />
              </div>

              <section className="rounded-xl border border-[#2A3140] bg-[#14171D] p-5 print-surface">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                  <h2 className="text-sm font-semibold text-[#F8FAFC]">
                    Growth Trajectory Over {years} Years
                  </h2>
                  <div className="flex items-center gap-4 text-xs text-[#94A3B8]">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-sm bg-[#6366F1]" />
                      Contributions
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-sm bg-[#10B981]" />
                      Total Balance
                    </span>
                  </div>
                </div>
                <div className="h-[300px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={result.series} margin={{ top: 8, right: 12, left: 4, bottom: 0 }}>
                      <defs>
                        <linearGradient id="ciBalanceGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor={CHART_COLORS.emerald} stopOpacity={0.35} />
                          <stop offset="95%" stopColor={CHART_COLORS.emerald} stopOpacity={0.02} />
                        </linearGradient>
                        <linearGradient id="ciContribGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor={CHART_COLORS.indigo} stopOpacity={0.35} />
                          <stop offset="95%" stopColor={CHART_COLORS.indigo} stopOpacity={0.04} />
                        </linearGradient>
                      </defs>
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
                      <Tooltip
                        formatter={(val, name) => [
                          formatCurrency(Number(val), currency),
                          name === 'balance' ? 'Total Balance' : 'Contributions',
                        ]}
                        labelFormatter={(label) => `Year ${label}`}
                        contentStyle={CHART_TOOLTIP_STYLE}
                      />
                      <Area
                        type="monotone"
                        dataKey="balance"
                        stroke={CHART_COLORS.emerald}
                        strokeWidth={2}
                        fill="url(#ciBalanceGrad)"
                        isAnimationActive={false}
                      />
                      <Area
                        type="monotone"
                        dataKey="contributions"
                        stroke={CHART_COLORS.indigo}
                        strokeWidth={2}
                        fill="url(#ciContribGrad)"
                        isAnimationActive={false}
                      />
                    </AreaChart>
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
