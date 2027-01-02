import React, { useMemo, useState } from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { TOOL_BY_ID } from '../../data/tools';
import { calculateBondValuation } from '../../utils/financeMath';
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
  StatusBadge,
  StepBreakdown,
  ToolHeader,
  ValidationNotice,
} from '../Common/SharedUI';

import type { ScenarioInputMap } from '../../types/scenarios';

interface BondProps {
  currency: CurrencyCode;
  isFavorite: boolean;
  onToggleFavorite: () => void;
  initialInputs?: ScenarioInputMap;
  onSaveScenario?: (inputs: ScenarioInputMap) => void;
}

const DEFAULTS = {
  faceValue: '1000',
  couponRatePct: '6.0',
  yearsToMaturity: '10',
  marketYieldPct: '7.5',
  marketPrice: '895',
  paymentsPerYear: 2 as 1 | 2,
};

export const BondValuation: React.FC<BondProps> = ({
  currency,
  isFavorite,
  onToggleFavorite,
  initialInputs,
  onSaveScenario,
}) => {
  const [faceValue, setFaceValue] = useState(String(initialInputs?.faceValue ?? DEFAULTS.faceValue));
  const [couponRate, setCouponRate] = useState(String(initialInputs?.couponRatePct ?? DEFAULTS.couponRatePct));
  const [years, setYears] = useState(String(initialInputs?.yearsToMaturity ?? DEFAULTS.yearsToMaturity));
  const [marketYield, setMarketYield] = useState(String(initialInputs?.marketYieldPct ?? DEFAULTS.marketYieldPct));
  const [marketPrice, setMarketPrice] = useState(String(initialInputs?.marketPrice ?? DEFAULTS.marketPrice));
  const [freq, setFreq] = useState<1 | 2>(() =>
    String(initialInputs?.paymentsPerYear) === '1' ? 1 : DEFAULTS.paymentsPerYear
  );

  const sym = CURRENCIES[currency].symbol;

  const result = useMemo(
    () =>
      calculateBondValuation({
        faceValue: safeNumber(faceValue, 0),
        couponRatePct: safeNumber(couponRate, 0),
        yearsToMaturity: safeNumber(years, 0),
        marketYieldPct: safeNumber(marketYield, 0),
        marketPrice: safeNumber(marketPrice, 0),
        paymentsPerYear: freq,
      }),
    [faceValue, couponRate, years, marketYield, marketPrice, freq]
  );

  const steps = useMemo(
    () => [
      {
        label: 'Coupon Payment per Period',
        formula: 'C = (Face Value × Coupon Rate) ÷ Payments per Year',
        calculation: `(${formatCurrency(safeNumber(faceValue), currency)} × ${formatPercent(safeNumber(couponRate))}) ÷ ${freq}`,
        result: formatCurrency(result.periodCoupon, currency),
      },
      {
        label: 'Theoretical Bond Price',
        formula: 'P = C × [1 − (1 + y)⁻ⁿ]/y + F / (1 + y)ⁿ',
        calculation: `n = ${Math.round(safeNumber(years) * freq)} periods at y = ${formatPercent(safeNumber(marketYield) / freq, 3)}/period`,
        result: formatCurrency(result.bondPrice, currency),
      },
      {
        label: 'Current Yield (at Market Price)',
        formula: 'Current Yield = Annual Coupon ÷ Market Price',
        calculation: `${formatCurrency(result.annualCoupon, currency)} ÷ ${formatCurrency(safeNumber(marketPrice), currency)}`,
        result: formatPercent(result.currentYieldPct),
      },
      {
        label: 'Approximate & Exact YTM',
        formula: 'Approx YTM = [Cₐ + (F − P)/t] ÷ [(F + P)/2]',
        calculation: `Exact YTM solved numerically via bisection`,
        result: `Approx ${result.approxYtmPct !== null ? formatPercent(result.approxYtmPct) : 'N/A'} · Exact ${result.exactYtmPct !== null ? formatPercent(result.exactYtmPct) : 'N/A'}`,
      },
    ],
    [faceValue, couponRate, years, marketYield, marketPrice, freq, result, currency]
  );

  const handleCopy = () => {
    const text = [
      'FinDesk Pro — Bond Valuation & YTM',
      `Intrinsic Bond Price: ${formatCurrency(result.bondPrice, currency)} (${result.statusLabel})`,
      `Annual Coupon: ${formatCurrency(result.annualCoupon, currency)}`,
      `Current Yield: ${formatPercent(result.currentYieldPct)}`,
      `Approx. YTM: ${result.approxYtmPct !== null ? formatPercent(result.approxYtmPct) : 'N/A'}`,
      `Exact YTM: ${result.exactYtmPct !== null ? formatPercent(result.exactYtmPct) : 'N/A'}`,
    ].join('\n');
    navigator.clipboard?.writeText(text).catch(() => {});
  };

  return (
    <div className="space-y-6">
      <ToolHeader
        tool={TOOL_BY_ID['bond-valuation']}
        isFavorite={isFavorite}
        onToggleFavorite={onToggleFavorite}
        onReset={() => {
          setFaceValue(DEFAULTS.faceValue);
          setCouponRate(DEFAULTS.couponRatePct);
          setYears(DEFAULTS.yearsToMaturity);
          setMarketYield(DEFAULTS.marketYieldPct);
          setMarketPrice(DEFAULTS.marketPrice);
          setFreq(DEFAULTS.paymentsPerYear);
        }}
        onCopyResults={handleCopy}
        onPrint={() => window.print()}
        onSaveScenario={
          onSaveScenario
            ? () =>
                onSaveScenario({
                  faceValue,
                  couponRatePct: couponRate,
                  yearsToMaturity: years,
                  marketYieldPct: marketYield,
                  marketPrice,
                  paymentsPerYear: String(freq),
                })
            : undefined
        }
      />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <section className="xl:col-span-4 rounded-xl border border-[#2A3140] bg-[#14171D] p-5 space-y-4 print-surface">
          <h2 className="text-sm font-semibold text-[#F8FAFC]">Bond Terms</h2>
          <NumberField id="bond-face" label="Face (Par) Value" value={faceValue} onChange={setFaceValue} prefix={sym} step={100} />
          <NumberField id="bond-coupon" label="Annual Coupon Rate" value={couponRate} onChange={setCouponRate} suffix="%" step={0.25} showSlider sliderMin={0} sliderMax={15} sliderStep={0.25} />
          <NumberField id="bond-years" label="Years to Maturity" value={years} onChange={setYears} suffix="yrs" min={1} max={50} step={1} showSlider sliderMin={1} sliderMax={30} sliderStep={1} />
          <NumberField id="bond-yield" label="Required Market Yield (for Pricing)" value={marketYield} onChange={setMarketYield} suffix="%" step={0.25} showSlider sliderMin={0} sliderMax={16} sliderStep={0.25} />
          <div className="pt-2 border-t border-[#2A3140] space-y-4">
            <NumberField id="bond-mkt-price" label="Observed Market Price (for YTM)" value={marketPrice} onChange={setMarketPrice} prefix={sym} step={10} />
            <div className="space-y-1.5">
              <span className="text-xs font-medium text-[#CBD5E1] block">Coupon Frequency</span>
              <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[#0B0D10] border border-[#2A3140]">
                <button
                  type="button"
                  onClick={() => setFreq(2)}
                  className={`py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                    freq === 2 ? 'bg-[#1C212B] text-[#10B981]' : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                  }`}
                >
                  Semi-Annual
                </button>
                <button
                  type="button"
                  onClick={() => setFreq(1)}
                  className={`py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                    freq === 1 ? 'bg-[#1C212B] text-[#10B981]' : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                  }`}
                >
                  Annual
                </button>
              </div>
            </div>
          </div>
        </section>

        <div className="xl:col-span-8 space-y-6">
          {!result.valid ? (
            <ValidationNotice message={result.error ?? 'Invalid bond inputs.'} />
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#2A3140] bg-[#14171D] px-5 py-3.5 print-surface">
                <div className="text-sm text-[#CBD5E1]">
                  At {formatPercent(safeNumber(marketYield))} yield vs. {formatPercent(safeNumber(couponRate))} coupon
                </div>
                <StatusBadge
                  status={result.statusLabel}
                  tone={
                    result.statusLabel === 'Trading at Premium'
                      ? 'emerald'
                      : result.statusLabel === 'Trading at Par'
                      ? 'amber'
                      : 'indigo'
                  }
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <KpiCard
                  label="Intrinsic Bond Price"
                  value={formatCurrency(result.bondPrice, currency)}
                  subtext={`Coupon: ${formatCurrency(result.periodCoupon, currency)} / period`}
                  accent="emerald"
                  prominent
                />
                <KpiCard label="Current Yield" value={formatPercent(result.currentYieldPct)} subtext="Annual coupon ÷ market price" />
                <KpiCard
                  label="Approx. YTM"
                  value={result.approxYtmPct !== null ? formatPercent(result.approxYtmPct) : 'N/A'}
                  subtext="Textbook formula estimate"
                  accent="indigo"
                />
                <KpiCard
                  label="Exact YTM"
                  value={result.exactYtmPct !== null ? formatPercent(result.exactYtmPct) : 'N/A'}
                  subtext="Solved numerically"
                />
              </div>

              <section className="rounded-xl border border-[#2A3140] bg-[#14171D] p-5 print-surface">
                <h2 className="text-sm font-semibold text-[#F8FAFC] mb-4">
                  Bond Price vs. Market Yield Curve (Inverse Relationship)
                </h2>
                <div className="h-[280px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={result.priceCurve} margin={{ top: 8, right: 16, left: 4, bottom: 0 }}>
                      <CartesianGrid stroke={CHART_COLORS.grid} strokeDasharray="3 3" />
                      <XAxis dataKey="yieldPct" tick={{ fill: CHART_COLORS.axis, fontSize: 11 }} tickFormatter={(v) => `${v}%`} stroke={CHART_COLORS.grid} />
                      <YAxis tick={{ fill: CHART_COLORS.axis, fontSize: 11 }} tickFormatter={(v) => `${sym}${Math.round(v)}`} stroke={CHART_COLORS.grid} width={64} />
                      <ReferenceLine y={safeNumber(faceValue)} stroke="#64748B" strokeDasharray="4 4" />
                      <Tooltip
                        formatter={(val) => formatCurrency(Number(val), currency)}
                        labelFormatter={(y) => `Yield: ${y}%`}
                        contentStyle={CHART_TOOLTIP_STYLE}
                        itemStyle={{ color: '#F8FAFC' }}
                      />
                      <Line type="monotone" dataKey="price" stroke={CHART_COLORS.emerald} strokeWidth={2.5} dot={{ r: 2.5 }} isAnimationActive={false} />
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
