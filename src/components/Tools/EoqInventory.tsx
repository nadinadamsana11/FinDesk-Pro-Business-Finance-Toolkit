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
import { calculateEoq } from '../../utils/financeMath';
import {
  CURRENCIES,
  formatAxisCurrency,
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
  StepBreakdown,
  ToolHeader,
  ValidationNotice,
} from '../Common/SharedUI';

import type { ScenarioInputMap } from '../../types/scenarios';

interface EoqInventoryProps {
  currency: CurrencyCode;
  isFavorite: boolean;
  onToggleFavorite: () => void;
  initialInputs?: ScenarioInputMap;
  onSaveScenario?: (inputs: ScenarioInputMap) => void;
}

const DEFAULTS = {
  annualDemand: '12000',
  orderingCost: '75',
  holdingCostPerUnit: '4.5',
  leadTimeDays: '7',
  workingDaysPerYear: '300',
  safetyStock: '80',
  unitPurchasePrice: '25',
};

export const EoqInventory: React.FC<EoqInventoryProps> = ({
  currency,
  isFavorite,
  onToggleFavorite,
  initialInputs,
  onSaveScenario,
}) => {
  const [annualDemand, setAnnualDemand] = useState(String(initialInputs?.annualDemand ?? DEFAULTS.annualDemand));
  const [orderingCost, setOrderingCost] = useState(String(initialInputs?.orderingCost ?? DEFAULTS.orderingCost));
  const [holdingCost, setHoldingCost] = useState(String(initialInputs?.holdingCostPerUnit ?? DEFAULTS.holdingCostPerUnit));
  const [leadTimeDays, setLeadTimeDays] = useState(String(initialInputs?.leadTimeDays ?? DEFAULTS.leadTimeDays));
  const [workingDays, setWorkingDays] = useState(String(initialInputs?.workingDaysPerYear ?? DEFAULTS.workingDaysPerYear));
  const [safetyStock, setSafetyStock] = useState(String(initialInputs?.safetyStock ?? DEFAULTS.safetyStock));
  const [unitPrice, setUnitPrice] = useState(String(initialInputs?.unitPurchasePrice ?? DEFAULTS.unitPurchasePrice));

  const sym = CURRENCIES[currency].symbol;

  const result = useMemo(
    () =>
      calculateEoq({
        annualDemand: safeNumber(annualDemand, 0),
        orderingCost: safeNumber(orderingCost, 0),
        holdingCostPerUnit: safeNumber(holdingCost, 0),
        leadTimeDays: safeNumber(leadTimeDays, 0),
        workingDaysPerYear: safeNumber(workingDays, 365),
        safetyStock: safeNumber(safetyStock, 0),
        unitPurchasePrice: safeNumber(unitPrice, 0),
      }),
    [annualDemand, orderingCost, holdingCost, leadTimeDays, workingDays, safetyStock, unitPrice]
  );

  const steps = useMemo(
    () => [
      {
        label: 'Economic Order Quantity (EOQ)',
        formula: 'EOQ = √(2 × D × S ÷ H)',
        calculation: `√(2 × ${safeNumber(annualDemand, 0).toLocaleString()} × ${formatCurrency(safeNumber(orderingCost, 0), currency)} ÷ ${formatCurrency(safeNumber(holdingCost, 0), currency)})`,
        result: `${formatNumber(result.eoq, 1)} units`,
      },
      {
        label: 'Optimal Orders per Year & Cycle Time',
        formula: 'Orders = D ÷ EOQ   |   Cycle Days = Working Days ÷ Orders',
        calculation: `${safeNumber(annualDemand, 0).toLocaleString()} ÷ ${formatNumber(result.eoq, 1)}`,
        result: `${formatNumber(result.ordersPerYear, 2)} orders · ${formatNumber(result.daysBetweenOrders, 1)} days`,
      },
      {
        label: 'Total Relevant Inventory Cost',
        formula: 'TC = (D/EOQ)×S + (EOQ/2)×H + (Safety Stock × H)',
        calculation: `${formatCurrency(result.annualOrderingCost, currency)} + ${formatCurrency(result.annualHoldingCost, currency)} + ${formatCurrency(result.safetyStockHoldingCost, currency)}`,
        result: formatCurrency(result.totalRelevantCost, currency),
      },
      {
        label: 'Reorder Point (ROP)',
        formula: 'ROP = (Daily Demand × Lead Time) + Safety Stock',
        calculation: `(${formatNumber(result.dailyDemand, 2)} × ${safeNumber(leadTimeDays, 0)}) + ${safeNumber(safetyStock, 0)}`,
        result: `${formatNumber(result.reorderPoint, 1)} units`,
      },
    ],
    [annualDemand, orderingCost, holdingCost, leadTimeDays, safetyStock, result, currency]
  );

  const handleCopy = () => {
    const text = [
      'FinDesk Pro — EOQ & Reorder Point Analysis',
      `Optimal Order Quantity (EOQ): ${formatNumber(result.eoq, 0)} units`,
      `Optimal Orders per Year: ${formatNumber(result.ordersPerYear, 2)}`,
      `Time Between Orders: ${formatNumber(result.daysBetweenOrders, 1)} days`,
      `Reorder Point (ROP): ${formatNumber(result.reorderPoint, 0)} units`,
      `Total Relevant Inventory Cost: ${formatCurrency(result.totalRelevantCost, currency)}`,
      `Total Cost incl. Goods: ${formatCurrency(result.totalAnnualCostWithGoods, currency)}`,
    ].join('\n');
    navigator.clipboard?.writeText(text).catch(() => {});
  };

  return (
    <div className="space-y-6">
      <ToolHeader
        tool={TOOL_BY_ID['eoq-inventory']}
        isFavorite={isFavorite}
        onToggleFavorite={onToggleFavorite}
        onReset={() => {
          setAnnualDemand(DEFAULTS.annualDemand);
          setOrderingCost(DEFAULTS.orderingCost);
          setHoldingCost(DEFAULTS.holdingCostPerUnit);
          setLeadTimeDays(DEFAULTS.leadTimeDays);
          setWorkingDays(DEFAULTS.workingDaysPerYear);
          setSafetyStock(DEFAULTS.safetyStock);
          setUnitPrice(DEFAULTS.unitPurchasePrice);
        }}
        onCopyResults={handleCopy}
        onPrint={() => window.print()}
        onSaveScenario={
          onSaveScenario
            ? () =>
                onSaveScenario({
                  annualDemand,
                  orderingCost,
                  holdingCostPerUnit: holdingCost,
                  leadTimeDays,
                  workingDaysPerYear: workingDays,
                  safetyStock,
                  unitPurchasePrice: unitPrice,
                })
            : undefined
        }
      />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <section className="xl:col-span-4 rounded-xl border border-[#2A3140] bg-[#14171D] p-5 space-y-4 print-surface">
          <h2 className="text-sm font-semibold text-[#F8FAFC]">Inventory Parameters</h2>
          <NumberField
            id="eoq-demand"
            label="Annual Demand (D)"
            value={annualDemand}
            onChange={setAnnualDemand}
            suffix="units"
            min={1}
            step={100}
          />
          <NumberField
            id="eoq-order-cost"
            label="Ordering Cost per Order (S)"
            value={orderingCost}
            onChange={setOrderingCost}
            prefix={sym}
            min={0}
            step={5}
          />
          <NumberField
            id="eoq-holding-cost"
            label="Annual Holding Cost / Unit (H)"
            value={holdingCost}
            onChange={setHoldingCost}
            prefix={sym}
            min={0}
            step={0.5}
          />
          <div className="grid grid-cols-2 gap-3">
            <NumberField
              id="eoq-lead"
              label="Lead Time"
              value={leadTimeDays}
              onChange={setLeadTimeDays}
              suffix="days"
              min={0}
              step={1}
            />
            <NumberField
              id="eoq-days"
              label="Working Days/Yr"
              value={workingDays}
              onChange={setWorkingDays}
              suffix="days"
              min={1}
              max={366}
              step={1}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <NumberField
              id="eoq-safety"
              label="Safety Stock"
              value={safetyStock}
              onChange={setSafetyStock}
              suffix="units"
              min={0}
              step={10}
            />
            <NumberField
              id="eoq-unit-price"
              label="Unit Price (opt.)"
              value={unitPrice}
              onChange={setUnitPrice}
              prefix={sym}
              min={0}
              step={1}
            />
          </div>
        </section>

        <div className="xl:col-span-8 space-y-6">
          {!result.valid ? (
            <ValidationNotice message={result.error ?? 'Invalid EOQ inputs.'} />
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <KpiCard
                  label="Optimal EOQ"
                  value={`${formatNumber(result.eoq, 0)}`}
                  subtext={`${formatNumber(result.eoq, 1)} units/order`}
                  accent="emerald"
                  prominent
                />
                <KpiCard
                  label="Reorder Point (ROP)"
                  value={`${formatNumber(result.reorderPoint, 0)} units`}
                  subtext={`Includes ${safeNumber(safetyStock, 0)} safety stock`}
                  accent="indigo"
                />
                <KpiCard
                  label="Orders per Year"
                  value={formatNumber(result.ordersPerYear, 2)}
                  subtext={`Every ${formatNumber(result.daysBetweenOrders, 1)} days`}
                />
                <KpiCard
                  label="Annual Inventory Cost"
                  value={formatCurrency(result.totalRelevantCost, currency)}
                  subtext={`Total w/ goods: ${formatCurrency(result.totalAnnualCostWithGoods, currency, { compact: true })}`}
                />
              </div>

              <section className="rounded-xl border border-[#2A3140] bg-[#14171D] p-5 print-surface">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                  <h2 className="text-sm font-semibold text-[#F8FAFC]">
                    EOQ Cost Trade-Off Curve
                  </h2>
                  <div className="flex flex-wrap items-center gap-4 text-xs text-[#94A3B8]">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-0.5 bg-[#10B981]" />
                      Total Relevant Cost
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-0.5 bg-[#6366F1]" />
                      Holding Cost
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-0.5 bg-[#F59E0B]" />
                      Ordering Cost
                    </span>
                  </div>
                </div>
                <div className="h-[280px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={result.curve} margin={{ top: 8, right: 16, left: 4, bottom: 0 }}>
                      <CartesianGrid stroke={CHART_COLORS.grid} strokeDasharray="3 3" />
                      <XAxis
                        dataKey="quantity"
                        tick={{ fill: CHART_COLORS.axis, fontSize: 11 }}
                        stroke={CHART_COLORS.grid}
                      />
                      <YAxis
                        tick={{ fill: CHART_COLORS.axis, fontSize: 11 }}
                        tickFormatter={(v) => formatAxisCurrency(v, currency)}
                        stroke={CHART_COLORS.grid}
                        width={64}
                      />
                      <Tooltip
                        formatter={(val, name) => [
                          formatCurrency(Number(val), currency),
                          name === 'totalInventoryCost'
                            ? 'Total Cost'
                            : name === 'holdingCost'
                            ? 'Holding Cost'
                            : 'Ordering Cost',
                        ]}
                        labelFormatter={(q) => `Order Qty: ${q} units`}
                        contentStyle={CHART_TOOLTIP_STYLE}
                      />
                      <ReferenceLine
                        x={Math.round(result.eoq)}
                        stroke="#10B981"
                        strokeDasharray="4 4"
                      />
                      <Line
                        type="monotone"
                        dataKey="totalInventoryCost"
                        stroke={CHART_COLORS.emerald}
                        strokeWidth={2.5}
                        dot={false}
                        isAnimationActive={false}
                      />
                      <Line
                        type="monotone"
                        dataKey="holdingCost"
                        stroke={CHART_COLORS.indigo}
                        strokeWidth={1.75}
                        dot={false}
                        isAnimationActive={false}
                      />
                      <Line
                        type="monotone"
                        dataKey="orderingCost"
                        stroke={CHART_COLORS.amber}
                        strokeWidth={1.75}
                        dot={false}
                        isAnimationActive={false}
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
