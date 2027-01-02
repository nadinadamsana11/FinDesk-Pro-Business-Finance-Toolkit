import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { TOOL_BY_ID } from '../../data/tools';
import { calculateCcc } from '../../utils/financeMath';
import {
  CURRENCIES,
  formatCurrency,
  formatNumber,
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

interface WorkingCapitalCccProps {
  currency: CurrencyCode;
  isFavorite: boolean;
  onToggleFavorite: () => void;
  initialInputs?: ScenarioInputMap;
  onSaveScenario?: (inputs: ScenarioInputMap) => void;
}

const DEFAULTS = {
  revenue: '1250000',
  cogs: '750000',
  averageInventory: '115000',
  averageReceivables: '140000',
  averagePayables: '82000',
  currentAssets: '380000',
  currentLiabilities: '210000',
};

export const WorkingCapitalCcc: React.FC<WorkingCapitalCccProps> = ({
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
      calculateCcc({
        revenue: safeNumber(inputs.revenue, 0),
        cogs: safeNumber(inputs.cogs, 0),
        averageInventory: safeNumber(inputs.averageInventory, 0),
        averageReceivables: safeNumber(inputs.averageReceivables, 0),
        averagePayables: safeNumber(inputs.averagePayables, 0),
        currentAssets: safeNumber(inputs.currentAssets, 0),
        currentLiabilities: safeNumber(inputs.currentLiabilities, 0),
      }),
    [inputs]
  );

  const chartData = useMemo(
    () => [
      { label: 'DIO (Inventory)', days: Number(result.dio.toFixed(1)), color: CHART_COLORS.indigo },
      { label: 'DSO (Receivables)', days: Number(result.dso.toFixed(1)), color: CHART_COLORS.amber },
      { label: 'DPO (Payables)', days: -Number(result.dpo.toFixed(1)), color: CHART_COLORS.rose },
      { label: 'Net CCC', days: Number(result.ccc.toFixed(1)), color: CHART_COLORS.emerald },
    ],
    [result]
  );

  const totalGross = Math.max(1, result.dio + result.dso);
  const dioShare = (result.dio / totalGross) * 100;
  const dsoShare = (result.dso / totalGross) * 100;
  const dpoShare = Math.min(100, (result.dpo / totalGross) * 100);

  const steps = useMemo(
    () => [
      {
        label: 'Days Inventory Outstanding (DIO)',
        formula: 'DIO = (Average Inventory ÷ COGS) × 365',
        calculation: `(${formatCurrency(safeNumber(inputs.averageInventory), currency)} ÷ ${formatCurrency(safeNumber(inputs.cogs), currency)}) × 365`,
        result: `${formatNumber(result.dio, 1)} days`,
      },
      {
        label: 'Days Sales Outstanding (DSO)',
        formula: 'DSO = (Average Receivables ÷ Revenue) × 365',
        calculation: `(${formatCurrency(safeNumber(inputs.averageReceivables), currency)} ÷ ${formatCurrency(safeNumber(inputs.revenue), currency)}) × 365`,
        result: `${formatNumber(result.dso, 1)} days`,
      },
      {
        label: 'Days Payable Outstanding (DPO)',
        formula: 'DPO = (Average Payables ÷ COGS) × 365',
        calculation: `(${formatCurrency(safeNumber(inputs.averagePayables), currency)} ÷ ${formatCurrency(safeNumber(inputs.cogs), currency)}) × 365`,
        result: `${formatNumber(result.dpo, 1)} days`,
      },
      {
        label: 'Net Cash Conversion Cycle (CCC)',
        formula: 'CCC = DIO + DSO − DPO',
        calculation: `${formatNumber(result.dio, 1)} + ${formatNumber(result.dso, 1)} − ${formatNumber(result.dpo, 1)}`,
        result: `${formatNumber(result.ccc, 1)} days`,
      },
    ],
    [inputs, result, currency]
  );

  const handleCopy = () => {
    const text = [
      'FinDesk Pro — Working Capital & Cash Conversion Cycle',
      `DIO: ${formatNumber(result.dio, 1)} days`,
      `DSO: ${formatNumber(result.dso, 1)} days`,
      `DPO: ${formatNumber(result.dpo, 1)} days`,
      `Operating Cycle (DIO + DSO): ${formatNumber(result.operatingCycle, 1)} days`,
      `Net Cash Conversion Cycle (CCC): ${formatNumber(result.ccc, 1)} days (${result.status})`,
      `Net Working Capital: ${formatCurrency(result.netWorkingCapital, currency)}`,
    ].join('\n');
    navigator.clipboard?.writeText(text).catch(() => {});
  };

  return (
    <div className="space-y-6">
      <ToolHeader
        tool={TOOL_BY_ID['working-capital-ccc']}
        isFavorite={isFavorite}
        onToggleFavorite={onToggleFavorite}
        onReset={() => setInputs(DEFAULTS)}
        onCopyResults={handleCopy}
        onPrint={() => window.print()}
        onSaveScenario={onSaveScenario ? () => onSaveScenario({ ...inputs }) : undefined}
      />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <section className="xl:col-span-4 rounded-xl border border-[#2A3140] bg-[#14171D] p-5 space-y-4 print-surface">
          <h2 className="text-sm font-semibold text-[#F8FAFC]">Cycle Inputs</h2>
          <NumberField id="ccc-rev" label="Annual Revenue" value={inputs.revenue} onChange={setField('revenue')} prefix={sym} step={10000} />
          <NumberField id="ccc-cogs" label="Annual COGS" value={inputs.cogs} onChange={setField('cogs')} prefix={sym} step={10000} />
          <NumberField id="ccc-inv" label="Average Inventory" value={inputs.averageInventory} onChange={setField('averageInventory')} prefix={sym} step={5000} />
          <NumberField id="ccc-ar" label="Average Accounts Receivable" value={inputs.averageReceivables} onChange={setField('averageReceivables')} prefix={sym} step={5000} />
          <NumberField id="ccc-ap" label="Average Accounts Payable" value={inputs.averagePayables} onChange={setField('averagePayables')} prefix={sym} step={5000} />
          <div className="pt-2 border-t border-[#2A3140] grid grid-cols-2 gap-3">
            <NumberField id="ccc-ca" label="Current Assets" value={inputs.currentAssets} onChange={setField('currentAssets')} prefix={sym} step={5000} />
            <NumberField id="ccc-cl" label="Current Liab." value={inputs.currentLiabilities} onChange={setField('currentLiabilities')} prefix={sym} step={5000} />
          </div>
        </section>

        <div className="xl:col-span-8 space-y-6">
          {!result.valid ? (
            <ValidationNotice message={result.error ?? 'Invalid CCC inputs.'} />
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <KpiCard
                  label="Net CCC"
                  value={`${formatNumber(result.ccc, 1)} days`}
                  subtext={`Operating cycle: ${formatNumber(result.operatingCycle, 1)} d`}
                  accent={result.ccc <= 30 ? 'emerald' : result.ccc <= 75 ? 'amber' : 'rose'}
                  prominent
                />
                <KpiCard label="DIO (Inventory)" value={`${formatNumber(result.dio, 1)} d`} subtext="Stock holding period" accent="indigo" />
                <KpiCard label="DSO (Receivables)" value={`${formatNumber(result.dso, 1)} d`} subtext="Collection period" accent="amber" />
                <KpiCard label="DPO (Payables)" value={`${formatNumber(result.dpo, 1)} d`} subtext="Supplier credit period" accent="rose" />
              </div>

              {/* Visual Timeline Bar */}
              <section className="rounded-xl border border-[#2A3140] bg-[#14171D] p-5 space-y-4 print-surface">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-semibold text-[#F8FAFC]">
                      Visual Cash Conversion Timeline
                    </h2>
                    <p className="text-xs text-[#94A3B8] mt-0.5">
                      Net Working Capital: <span className="font-mono text-[#F8FAFC]">{formatCurrency(result.netWorkingCapital, currency)}</span>
                    </p>
                  </div>
                  <StatusBadge status={result.status} />
                </div>

                <div className="space-y-3">
                  <div>
                    <div className="flex justify-between text-[11px] text-[#94A3B8] mb-1">
                      <span>Operating Cycle ({formatNumber(result.operatingCycle, 1)} days)</span>
                      <span>DIO {formatNumber(result.dio, 1)}d + DSO {formatNumber(result.dso, 1)}d</span>
                    </div>
                    <div className="h-7 w-full rounded-lg bg-[#0B0D10] overflow-hidden flex border border-[#2A3140]">
                      <div
                        style={{ width: `${dioShare}%` }}
                        className="bg-[#6366F1] flex items-center justify-center text-[11px] font-mono text-white font-semibold truncate px-1"
                      >
                        DIO
                      </div>
                      <div
                        style={{ width: `${dsoShare}%` }}
                        className="bg-amber-500 flex items-center justify-center text-[11px] font-mono text-[#0B0D10] font-semibold truncate px-1"
                      >
                        DSO
                      </div>
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-[11px] text-[#94A3B8] mb-1">
                      <span>Supplier Financing Offset (DPO: {formatNumber(result.dpo, 1)} days)</span>
                      <span>Gap financed = CCC ({formatNumber(result.ccc, 1)} days)</span>
                    </div>
                    <div className="h-7 w-full rounded-lg bg-[#0B0D10] overflow-hidden flex border border-[#2A3140]">
                      <div
                        style={{ width: `${dpoShare}%` }}
                        className="bg-rose-500/80 flex items-center justify-center text-[11px] font-mono text-white font-semibold truncate px-1"
                      >
                        DPO
                      </div>
                      <div className="flex-1 bg-[#10B981]/25 flex items-center justify-center text-[11px] font-mono text-[#34D399] font-semibold truncate px-1">
                        {result.ccc >= 0 ? `CCC (${formatNumber(result.ccc, 1)}d)` : 'Cash Surplus'}
                      </div>
                    </div>
                  </div>
                </div>
              </section>

              <section className="rounded-xl border border-[#2A3140] bg-[#14171D] p-5 print-surface">
                <h2 className="text-sm font-semibold text-[#F8FAFC] mb-4">
                  Cycle Component Days Comparison
                </h2>
                <div className="h-[240px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData} margin={{ top: 8, right: 16, left: 4, bottom: 0 }}>
                      <CartesianGrid stroke={CHART_COLORS.grid} strokeDasharray="3 3" />
                      <XAxis dataKey="label" tick={{ fill: CHART_COLORS.axis, fontSize: 11 }} stroke={CHART_COLORS.grid} />
                      <YAxis tick={{ fill: CHART_COLORS.axis, fontSize: 11 }} stroke={CHART_COLORS.grid} unit="d" />
                      <ReferenceLine y={0} stroke="#475569" />
                      <Tooltip
                        formatter={(val) => `${val} days`}
                        contentStyle={CHART_TOOLTIP_STYLE}
                        itemStyle={{ color: '#F8FAFC' }}
                      />
                      <Bar dataKey="days" radius={[6, 6, 0, 0]} maxBarSize={64} isAnimationActive={false}>
                        {chartData.map((entry) => (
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
