import React, { useMemo, useState } from 'react';
import {
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import { TOOL_BY_ID } from '../../data/tools';
import { calculateLoanAmortization } from '../../utils/financeMath';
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

interface LoanAmortizationProps {
  currency: CurrencyCode;
  isFavorite: boolean;
  onToggleFavorite: () => void;
  initialInputs?: ScenarioInputMap;
  onSaveScenario?: (inputs: ScenarioInputMap) => void;
}

const DEFAULT_LOAN = {
  principal: '250000',
  annualRatePct: '6.5',
  years: '30',
};

export const LoanAmortization: React.FC<LoanAmortizationProps> = ({
  currency,
  isFavorite,
  onToggleFavorite,
  initialInputs,
  onSaveScenario,
}) => {
  const [principal, setPrincipal] = useState(String(initialInputs?.principal ?? DEFAULT_LOAN.principal));
  const [annualRatePct, setAnnualRatePct] = useState(String(initialInputs?.annualRatePct ?? DEFAULT_LOAN.annualRatePct));
  const [years, setYears] = useState(String(initialInputs?.years ?? DEFAULT_LOAN.years));
  const [scheduleView, setScheduleView] = useState<'yearly' | 'monthly'>('yearly');

  const sym = CURRENCIES[currency].symbol;

  const result = useMemo(
    () =>
      calculateLoanAmortization({
        principal: safeNumber(principal, 0),
        annualRatePct: safeNumber(annualRatePct, 0),
        years: safeNumber(years, 0),
      }),
    [principal, annualRatePct, years]
  );

  const pieData = useMemo(
    () => [
      { name: 'Principal', value: Math.max(0, safeNumber(principal, 0)), color: CHART_COLORS.emerald },
      { name: 'Total Interest', value: Math.max(0, result.totalInterest), color: CHART_COLORS.indigo },
    ],
    [principal, result.totalInterest]
  );

  const steps = useMemo(() => {
    const P = safeNumber(principal, 0);
    const rate = safeNumber(annualRatePct, 0);
    const r = rate / 100 / 12;
    const n = result.totalMonths;
    return [
      {
        label: 'Convert Annual Rate to Monthly Rate',
        formula: 'r = (Annual Rate / 100) ÷ 12',
        calculation: `(${rate}% / 100) ÷ 12`,
        result: `${(r * 100).toFixed(4)}% / mo`,
      },
      {
        label: 'Calculate Total Number of Monthly Payments',
        formula: 'n = Years × 12',
        calculation: `${safeNumber(years, 0)} × 12`,
        result: `${n} months`,
      },
      {
        label: 'Compute Fixed Monthly Payment (EMI)',
        formula: 'PMT = P × [ r(1 + r)ⁿ ] / [ (1 + r)ⁿ − 1 ]',
        calculation: `${formatCurrency(P, currency)} × [${r.toFixed(5)}(1 + ${r.toFixed(5)})^${n}] / [(1 + ${r.toFixed(5)})^${n} − 1]`,
        result: formatCurrency(result.monthlyPayment, currency),
      },
      {
        label: 'Compute Total Interest Payable',
        formula: 'Total Interest = (PMT × n) − P',
        calculation: `(${formatCurrency(result.monthlyPayment, currency)} × ${n}) − ${formatCurrency(P, currency)}`,
        result: formatCurrency(result.totalInterest, currency),
      },
    ];
  }, [principal, annualRatePct, years, result, currency]);

  const handleCopy = () => {
    const text = [
      'FinDesk Pro — Loan & Mortgage Amortization',
      `Loan Principal: ${formatCurrency(safeNumber(principal, 0), currency)}`,
      `Annual Interest Rate: ${formatPercent(safeNumber(annualRatePct, 0))}`,
      `Term: ${years} years (${result.totalMonths} months)`,
      `Monthly Payment (EMI): ${formatCurrency(result.monthlyPayment, currency)}`,
      `Total Interest: ${formatCurrency(result.totalInterest, currency)}`,
      `Total Payable: ${formatCurrency(result.totalPayment, currency)}`,
    ].join('\n');
    navigator.clipboard?.writeText(text).catch(() => {});
  };

  return (
    <div className="space-y-6">
      <ToolHeader
        tool={TOOL_BY_ID['loan-amortization']}
        isFavorite={isFavorite}
        onToggleFavorite={onToggleFavorite}
        onReset={() => {
          setPrincipal(DEFAULT_LOAN.principal);
          setAnnualRatePct(DEFAULT_LOAN.annualRatePct);
          setYears(DEFAULT_LOAN.years);
        }}
        onCopyResults={handleCopy}
        onPrint={() => window.print()}
        onSaveScenario={
          onSaveScenario
            ? () => onSaveScenario({ principal, annualRatePct, years })
            : undefined
        }
      />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Inputs Panel */}
        <section className="xl:col-span-4 rounded-xl border border-[#2A3140] bg-[#14171D] p-5 space-y-5 print-surface">
          <h2 className="text-sm font-semibold text-[#F8FAFC]">Loan Parameters</h2>
          <NumberField
            id="loan-principal"
            label="Loan Principal Amount"
            value={principal}
            onChange={setPrincipal}
            prefix={sym}
            min={0}
            step={1000}
            showSlider
            sliderMin={10000}
            sliderMax={1500000}
            sliderStep={5000}
          />
          <NumberField
            id="loan-rate"
            label="Annual Interest Rate (APR)"
            value={annualRatePct}
            onChange={setAnnualRatePct}
            suffix="%"
            min={0}
            max={40}
            step={0.1}
            showSlider
            sliderMin={0}
            sliderMax={20}
            sliderStep={0.1}
          />
          <NumberField
            id="loan-years"
            label="Loan Term"
            value={years}
            onChange={setYears}
            suffix="yrs"
            min={1}
            max={50}
            step={1}
            showSlider
            sliderMin={1}
            sliderMax={40}
            sliderStep={1}
            hint={`${result.totalMonths} payments`}
          />
        </section>

        {/* Outputs & Chart */}
        <div className="xl:col-span-8 space-y-6">
          {!result.valid ? (
            <ValidationNotice message={result.error ?? 'Invalid inputs.'} />
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <KpiCard
                  label="Monthly Payment (EMI)"
                  value={formatCurrency(result.monthlyPayment, currency)}
                  subtext={`${result.totalMonths} fixed monthly installments`}
                  accent="emerald"
                  prominent
                />
                <KpiCard
                  label="Total Interest Payable"
                  value={formatCurrency(result.totalInterest, currency)}
                  subtext={`${formatPercent(result.interestToPrincipalPct, 1)} of principal`}
                  accent="indigo"
                />
                <KpiCard
                  label="Total Amount Payable"
                  value={formatCurrency(result.totalPayment, currency)}
                  subtext="Principal + cumulative interest"
                />
              </div>

              <section className="rounded-xl border border-[#2A3140] bg-[#14171D] p-5 print-surface">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                  <h2 className="text-sm font-semibold text-[#F8FAFC]">
                    Principal vs. Interest Breakdown
                  </h2>
                  <div className="flex items-center gap-4 text-xs text-[#94A3B8]">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-sm bg-[#10B981]" />
                      Principal ({formatPercent((safeNumber(principal, 0) / Math.max(1, result.totalPayment)) * 100, 1)})
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-sm bg-[#6366F1]" />
                      Interest ({formatPercent((result.totalInterest / Math.max(1, result.totalPayment)) * 100, 1)})
                    </span>
                  </div>
                </div>
                <div className="h-[260px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={pieData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={70}
                        outerRadius={105}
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
              </section>
            </>
          )}
        </div>
      </div>

      {result.valid && (
        <>
          <StepBreakdown steps={steps} />

          {/* Amortization Schedule Table */}
          <section className="rounded-xl border border-[#2A3140] bg-[#14171D] overflow-hidden print-surface">
            <div className="px-5 py-4 border-b border-[#2A3140] flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-[#F8FAFC]">
                  Amortization Schedule
                </h2>
                <p className="text-xs text-[#94A3B8] mt-0.5">
                  {scheduleView === 'yearly'
                    ? `Annual summary across ${result.yearlySchedule.length} years`
                    : `Showing ${result.monthlySchedule.length} monthly installments`}
                </p>
              </div>
              <div className="flex items-center gap-1 p-1 rounded-lg bg-[#0B0D10] border border-[#2A3140] no-print">
                <button
                  type="button"
                  onClick={() => setScheduleView('yearly')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    scheduleView === 'yearly'
                      ? 'bg-[#1C212B] text-[#10B981]'
                      : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                  }`}
                >
                  Yearly
                </button>
                <button
                  type="button"
                  onClick={() => setScheduleView('monthly')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    scheduleView === 'monthly'
                      ? 'bg-[#1C212B] text-[#10B981]'
                      : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                  }`}
                >
                  Monthly
                </button>
              </div>
            </div>

            <div className="overflow-x-auto max-h-[420px] overflow-y-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="sticky top-0 bg-[#1C212B] text-[#94A3B8]">
                  <tr>
                    <th className="px-4 py-3 font-medium">
                      {scheduleView === 'yearly' ? 'Year' : 'Month'}
                    </th>
                    <th className="px-4 py-3 font-medium text-right">Payment</th>
                    <th className="px-4 py-3 font-medium text-right">Principal</th>
                    <th className="px-4 py-3 font-medium text-right">Interest</th>
                    <th className="px-4 py-3 font-medium text-right">Cumulative Interest</th>
                    <th className="px-4 py-3 font-medium text-right">Ending Balance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#2A3140]/70 font-mono tabular-nums">
                  {scheduleView === 'yearly'
                    ? result.yearlySchedule.map((row) => (
                        <tr key={row.year} className="hover:bg-[#1C212B]/45 transition-colors">
                          <td className="px-4 py-2.5 text-[#F8FAFC]">Year {row.year}</td>
                          <td className="px-4 py-2.5 text-right text-[#CBD5E1]">
                            {formatCurrency(row.payment, currency)}
                          </td>
                          <td className="px-4 py-2.5 text-right text-[#10B981]">
                            {formatCurrency(row.principal, currency)}
                          </td>
                          <td className="px-4 py-2.5 text-right text-[#818CF8]">
                            {formatCurrency(row.interest, currency)}
                          </td>
                          <td className="px-4 py-2.5 text-right text-[#94A3B8]">
                            {formatCurrency(row.cumulativeInterest, currency)}
                          </td>
                          <td className="px-4 py-2.5 text-right text-[#F8FAFC]">
                            {formatCurrency(row.endingBalance, currency)}
                          </td>
                        </tr>
                      ))
                    : result.monthlySchedule.map((row) => (
                        <tr key={row.month} className="hover:bg-[#1C212B]/45 transition-colors">
                          <td className="px-4 py-2.5 text-[#F8FAFC]">
                            Mo {row.month} <span className="text-[#64748B]">(Y{row.year})</span>
                          </td>
                          <td className="px-4 py-2.5 text-right text-[#CBD5E1]">
                            {formatCurrency(row.payment, currency)}
                          </td>
                          <td className="px-4 py-2.5 text-right text-[#10B981]">
                            {formatCurrency(row.principal, currency)}
                          </td>
                          <td className="px-4 py-2.5 text-right text-[#818CF8]">
                            {formatCurrency(row.interest, currency)}
                          </td>
                          <td className="px-4 py-2.5 text-right text-[#94A3B8]">
                            {formatCurrency(row.cumulativeInterest, currency)}
                          </td>
                          <td className="px-4 py-2.5 text-right text-[#F8FAFC]">
                            {formatCurrency(row.balance, currency)}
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
