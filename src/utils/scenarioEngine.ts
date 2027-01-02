import {
  COMPOUND_FREQUENCY_MAP,
  calculateBondValuation,
  calculateBreakEven,
  calculateCcc,
  calculateCompoundInterest,
  calculateDepreciation,
  calculateElasticity,
  calculateEoq,
  calculateFinancialRatios,
  calculateLoanAmortization,
  calculateMarginMarkup,
  calculateNpvIrrPayback,
  calculateWacc,
  type CompoundFrequency,
  type MarginSolveMode,
} from './financeMath';
import {
  formatCurrency,
  formatNumber,
  formatPercent,
  safeNumber,
  type CurrencyCode,
} from './formatters';
import type {
  CalculatorToolId,
  SavedScenario,
  ScenarioInputMap,
  ScenarioMetricRow,
  ScenarioSnapshot,
} from '../types/scenarios';

export const SCENARIOS_STORAGE_KEY = 'findesk_pro_saved_scenarios';

export const STARTER_SCENARIOS: SavedScenario[] = [
  {
    id: 'starter-loan-base',
    name: '30-Yr Standard (6.5%)',
    toolId: 'loan-amortization',
    inputs: { principal: '250000', annualRatePct: '6.5', years: '30' },
    notes: 'Baseline fixed-rate mortgage assumption.',
    createdAt: '2027-01-01T09:00:00.000Z',
    updatedAt: '2027-01-01T09:00:00.000Z',
  },
  {
    id: 'starter-loan-refi',
    name: '15-Yr Accelerated (5.75%)',
    toolId: 'loan-amortization',
    inputs: { principal: '250000', annualRatePct: '5.75', years: '15' },
    notes: 'Higher EMI with substantial lifetime interest savings.',
    createdAt: '2027-01-01T09:05:00.000Z',
    updatedAt: '2027-01-01T09:05:00.000Z',
  },
  {
    id: 'starter-npv-base',
    name: 'Project Alpha (10% WACC)',
    toolId: 'npv-irr-payback',
    inputs: {
      discountRatePct: '10',
      cashFlows: ['-100000', '28000', '34000', '38000', '42000', '25000'],
    },
    notes: 'Expected base-case capital budgeting forecast.',
    createdAt: '2027-01-01T09:10:00.000Z',
    updatedAt: '2027-01-01T09:10:00.000Z',
  },
  {
    id: 'starter-npv-stress',
    name: 'Project Alpha (14% Stress)',
    toolId: 'npv-irr-payback',
    inputs: {
      discountRatePct: '14',
      cashFlows: ['-100000', '22000', '28000', '32000', '34000', '20000'],
    },
    notes: 'Conservative downside test at higher hurdle rate.',
    createdAt: '2027-01-01T09:15:00.000Z',
    updatedAt: '2027-01-01T09:15:00.000Z',
  },
];

function str(inputs: ScenarioInputMap, key: string, fallback = ''): string {
  const val = inputs[key];
  if (typeof val === 'string') return val;
  if (typeof val === 'number') return String(val);
  return fallback;
}

function num(inputs: ScenarioInputMap, key: string, fallback = 0): number {
  return safeNumber(inputs[key], fallback);
}

export function evaluateScenarioSnapshot(
  toolId: CalculatorToolId,
  inputs: ScenarioInputMap,
  currency: CurrencyCode
): ScenarioSnapshot {
  const c = (v: number | null | undefined, opts?: { signed?: boolean }) =>
    formatCurrency(v, currency, opts);
  const p = (v: number | null | undefined, dec = 2, signed = false) =>
    formatPercent(v, dec, signed);

  switch (toolId) {
    case 'loan-amortization': {
      const principal = num(inputs, 'principal', 0);
      const annualRatePct = num(inputs, 'annualRatePct', 0);
      const years = num(inputs, 'years', 0);
      const res = calculateLoanAmortization({ principal, annualRatePct, years });
      return {
        valid: res.valid,
        error: res.error,
        headlineLabel: 'Monthly Payment (EMI)',
        headlineValue: c(res.monthlyPayment),
        headlineRaw: res.valid ? res.monthlyPayment : null,
        assumptions: [
          { key: 'principal', label: 'Loan Principal', value: c(principal), rawValue: principal, unit: 'currency' },
          { key: 'annualRatePct', label: 'Annual Rate (APR)', value: p(annualRatePct), rawValue: annualRatePct, unit: 'percent' },
          { key: 'years', label: 'Loan Term', value: `${formatNumber(years, 0)} yrs`, rawValue: years, unit: 'years' },
        ],
        outputs: [
          { key: 'monthlyPayment', label: 'Monthly Payment (EMI)', value: c(res.monthlyPayment), rawValue: res.monthlyPayment, unit: 'currency', higherIsBetter: false },
          { key: 'totalInterest', label: 'Total Interest', value: c(res.totalInterest), rawValue: res.totalInterest, unit: 'currency', higherIsBetter: false },
          { key: 'totalPayment', label: 'Total Payable', value: c(res.totalPayment), rawValue: res.totalPayment, unit: 'currency', higherIsBetter: false },
          { key: 'interestRatio', label: 'Interest / Principal', value: p(res.interestToPrincipalPct, 1), rawValue: res.interestToPrincipalPct, unit: 'percent', higherIsBetter: false },
        ],
      };
    }

    case 'compound-interest': {
      const mode = str(inputs, 'mode', 'FV') === 'PV' ? 'PV' : 'FV';
      const initialAmount = num(inputs, 'initialAmount', 0);
      const periodicContribution = num(inputs, 'periodicContribution', 0);
      const annualRatePct = num(inputs, 'annualRatePct', 0);
      const years = num(inputs, 'years', 0);
      const freqRaw = str(inputs, 'frequency', 'monthly');
      const frequency: CompoundFrequency =
        freqRaw in COMPOUND_FREQUENCY_MAP ? (freqRaw as CompoundFrequency) : 'monthly';
      const res = calculateCompoundInterest({
        mode,
        initialAmount,
        periodicContribution,
        annualRatePct,
        years,
        frequency,
      });
      return {
        valid: res.valid,
        error: res.error,
        headlineLabel: mode === 'FV' ? 'Future Value' : 'Required PV',
        headlineValue: c(mode === 'FV' ? res.futureValue : res.presentValue),
        headlineRaw: res.valid ? (mode === 'FV' ? res.futureValue : res.presentValue) : null,
        assumptions: [
          { key: 'mode', label: 'Solve Mode', value: mode, unit: 'text' },
          { key: 'initialAmount', label: mode === 'FV' ? 'Initial Lump Sum' : 'Target FV', value: c(initialAmount), rawValue: initialAmount, unit: 'currency' },
          { key: 'periodicContribution', label: 'Periodic Contribution', value: c(periodicContribution), rawValue: periodicContribution, unit: 'currency' },
          { key: 'annualRatePct', label: 'Annual Rate', value: p(annualRatePct), rawValue: annualRatePct, unit: 'percent' },
          { key: 'years', label: 'Horizon', value: `${formatNumber(years, 0)} yrs`, rawValue: years, unit: 'years' },
          { key: 'frequency', label: 'Compounding', value: COMPOUND_FREQUENCY_MAP[frequency].label, unit: 'text' },
        ],
        outputs: [
          { key: 'futureValue', label: 'Future Value (FV)', value: c(res.futureValue), rawValue: res.futureValue, unit: 'currency', higherIsBetter: true },
          { key: 'presentValue', label: 'Present Value (PV)', value: c(res.presentValue), rawValue: res.presentValue, unit: 'currency', higherIsBetter: false },
          { key: 'totalContributions', label: 'Total Contributions', value: c(res.totalContributions), rawValue: res.totalContributions, unit: 'currency' },
          { key: 'totalInterest', label: 'Interest Earned', value: c(res.totalInterest), rawValue: res.totalInterest, unit: 'currency', higherIsBetter: true },
          { key: 'ear', label: 'Effective Annual Rate', value: p(res.effectiveAnnualRatePct), rawValue: res.effectiveAnnualRatePct, unit: 'percent', higherIsBetter: true },
        ],
      };
    }

    case 'npv-irr-payback': {
      const discountRatePct = num(inputs, 'discountRatePct', 10);
      const flowsRaw = Array.isArray(inputs.cashFlows) ? inputs.cashFlows : [];
      const flows = flowsRaw.map((f) => safeNumber(f, 0));
      const res = calculateNpvIrrPayback(flows, discountRatePct);
      return {
        valid: res.valid,
        error: res.error,
        headlineLabel: 'Net Present Value',
        headlineValue: c(res.npv, { signed: true }),
        headlineRaw: res.valid ? res.npv : null,
        assumptions: [
          { key: 'discountRatePct', label: 'Discount Rate', value: p(discountRatePct), rawValue: discountRatePct, unit: 'percent' },
          { key: 'initialOutlay', label: 'Year 0 Outlay', value: c(flows[0] ?? 0), rawValue: flows[0] ?? 0, unit: 'currency' },
          { key: 'periods', label: 'Inflow Years', value: `${Math.max(0, flows.length - 1)} yrs`, rawValue: Math.max(0, flows.length - 1), unit: 'years' },
          { key: 'totalInflows', label: 'Total Inflows', value: c(res.totalInflows), rawValue: res.totalInflows, unit: 'currency' },
        ],
        outputs: [
          { key: 'npv', label: 'Net Present Value', value: c(res.npv, { signed: true }), rawValue: res.npv, unit: 'currency', higherIsBetter: true },
          { key: 'irr', label: 'IRR', value: res.irrPct !== null ? p(res.irrPct) : 'N/A', rawValue: res.irrPct, unit: 'percent', higherIsBetter: true },
          { key: 'pi', label: 'Profitability Index', value: res.profitabilityIndex !== null ? `${formatNumber(res.profitabilityIndex, 3)}x` : 'N/A', rawValue: res.profitabilityIndex, unit: 'ratio', higherIsBetter: true },
          { key: 'simplePayback', label: 'Simple Payback', value: res.simplePaybackYears !== null ? `${formatNumber(res.simplePaybackYears, 2)} yrs` : 'Never', rawValue: res.simplePaybackYears, unit: 'years', higherIsBetter: false },
          { key: 'discPayback', label: 'Discounted Payback', value: res.discountedPaybackYears !== null ? `${formatNumber(res.discountedPaybackYears, 2)} yrs` : 'Never', rawValue: res.discountedPaybackYears, unit: 'years', higherIsBetter: false },
          { key: 'recommendation', label: 'Decision', value: res.recommendation, unit: 'text' },
        ],
      };
    }

    case 'break-even': {
      const fixedCosts = num(inputs, 'fixedCosts', 0);
      const variableCostPerUnit = num(inputs, 'variableCostPerUnit', 0);
      const sellingPricePerUnit = num(inputs, 'sellingPricePerUnit', 0);
      const expectedUnits = num(inputs, 'expectedUnits', 0);
      const res = calculateBreakEven({
        fixedCosts,
        variableCostPerUnit,
        sellingPricePerUnit,
        expectedUnits,
      });
      return {
        valid: res.valid,
        error: res.error,
        headlineLabel: 'BEP Units',
        headlineValue: res.valid ? `${formatNumber(res.bepUnits, 0)} units` : 'Invalid',
        headlineRaw: res.valid ? res.bepUnits : null,
        assumptions: [
          { key: 'fixedCosts', label: 'Fixed Costs', value: c(fixedCosts), rawValue: fixedCosts, unit: 'currency' },
          { key: 'variableCostPerUnit', label: 'Variable Cost / Unit', value: c(variableCostPerUnit), rawValue: variableCostPerUnit, unit: 'currency' },
          { key: 'sellingPricePerUnit', label: 'Selling Price / Unit', value: c(sellingPricePerUnit), rawValue: sellingPricePerUnit, unit: 'currency' },
          { key: 'expectedUnits', label: 'Expected Volume', value: `${formatNumber(expectedUnits, 0)} units`, rawValue: expectedUnits, unit: 'units' },
        ],
        outputs: [
          { key: 'bepUnits', label: 'Break-Even Units', value: res.valid ? `${formatNumber(res.bepUnits, 1)} units` : 'N/A', rawValue: res.valid ? res.bepUnits : null, unit: 'units', higherIsBetter: false },
          { key: 'bepRevenue', label: 'Break-Even Revenue', value: res.valid ? c(res.bepRevenue) : 'N/A', rawValue: res.valid ? res.bepRevenue : null, unit: 'currency', higherIsBetter: false },
          { key: 'cmPerUnit', label: 'CM per Unit', value: c(res.contributionMarginPerUnit), rawValue: res.contributionMarginPerUnit, unit: 'currency', higherIsBetter: true },
          { key: 'cmRatio', label: 'CM Ratio', value: p(res.contributionMarginRatioPct), rawValue: res.contributionMarginRatioPct, unit: 'percent', higherIsBetter: true },
          { key: 'profitExpected', label: 'Profit @ Expected Vol.', value: c(res.profitAtExpected, { signed: true }), rawValue: res.profitAtExpected, unit: 'currency', higherIsBetter: true },
          { key: 'mosPct', label: 'Margin of Safety', value: p(res.marginOfSafetyPct, 1), rawValue: res.marginOfSafetyPct, unit: 'percent', higherIsBetter: true },
        ],
      };
    }

    case 'margin-markup': {
      const modeRaw = str(inputs, 'mode', 'cost-price');
      const mode: MarginSolveMode =
        modeRaw === 'cost-margin' || modeRaw === 'cost-markup' || modeRaw === 'price-margin'
          ? modeRaw
          : 'cost-price';
      const inputA = num(inputs, 'inputA', 0);
      const inputB = num(inputs, 'inputB', 0);
      const discountPct = num(inputs, 'discountPct', 0);
      const res = calculateMarginMarkup(mode, inputA, inputB, discountPct);
      return {
        valid: res.valid,
        error: res.error,
        headlineLabel: 'Gross Margin %',
        headlineValue: p(res.marginPct),
        headlineRaw: res.valid ? res.marginPct : null,
        assumptions: [
          { key: 'cost', label: 'Unit Cost', value: c(res.cost), rawValue: res.cost, unit: 'currency' },
          { key: 'sellingPrice', label: 'Regular Price', value: c(res.sellingPrice), rawValue: res.sellingPrice, unit: 'currency' },
          { key: 'discountPct', label: 'Discount %', value: p(discountPct, 1), rawValue: discountPct, unit: 'percent' },
        ],
        outputs: [
          { key: 'grossProfit', label: 'Gross Profit', value: c(res.grossProfit), rawValue: res.grossProfit, unit: 'currency', higherIsBetter: true },
          { key: 'marginPct', label: 'Gross Margin %', value: p(res.marginPct), rawValue: res.marginPct, unit: 'percent', higherIsBetter: true },
          { key: 'markupPct', label: 'Markup %', value: p(res.markupPct), rawValue: res.markupPct, unit: 'percent', higherIsBetter: true },
          { key: 'discountedPrice', label: 'Discounted Price', value: c(res.discountedPrice), rawValue: res.discountedPrice, unit: 'currency' },
          { key: 'marginAfterDiscount', label: 'Margin After Disc.', value: p(res.marginAfterDiscountPct), rawValue: res.marginAfterDiscountPct, unit: 'percent', higherIsBetter: true },
        ],
      };
    }

    case 'eoq-inventory': {
      const annualDemand = num(inputs, 'annualDemand', 0);
      const orderingCost = num(inputs, 'orderingCost', 0);
      const holdingCostPerUnit = num(inputs, 'holdingCostPerUnit', 0);
      const leadTimeDays = num(inputs, 'leadTimeDays', 0);
      const workingDaysPerYear = num(inputs, 'workingDaysPerYear', 300);
      const safetyStock = num(inputs, 'safetyStock', 0);
      const unitPurchasePrice = num(inputs, 'unitPurchasePrice', 0);
      const res = calculateEoq({
        annualDemand,
        orderingCost,
        holdingCostPerUnit,
        leadTimeDays,
        workingDaysPerYear,
        safetyStock,
        unitPurchasePrice,
      });
      return {
        valid: res.valid,
        error: res.error,
        headlineLabel: 'Optimal EOQ',
        headlineValue: `${formatNumber(res.eoq, 0)} units`,
        headlineRaw: res.valid ? res.eoq : null,
        assumptions: [
          { key: 'annualDemand', label: 'Annual Demand (D)', value: formatNumber(annualDemand, 0), rawValue: annualDemand, unit: 'units' },
          { key: 'orderingCost', label: 'Order Cost (S)', value: c(orderingCost), rawValue: orderingCost, unit: 'currency' },
          { key: 'holdingCostPerUnit', label: 'Holding Cost (H)', value: c(holdingCostPerUnit), rawValue: holdingCostPerUnit, unit: 'currency' },
          { key: 'safetyStock', label: 'Safety Stock', value: formatNumber(safetyStock, 0), rawValue: safetyStock, unit: 'units' },
          { key: 'leadTimeDays', label: 'Lead Time', value: `${leadTimeDays} days`, rawValue: leadTimeDays, unit: 'days' },
        ],
        outputs: [
          { key: 'eoq', label: 'Optimal EOQ', value: `${formatNumber(res.eoq, 1)} units`, rawValue: res.eoq, unit: 'units' },
          { key: 'ordersPerYear', label: 'Orders / Year', value: formatNumber(res.ordersPerYear, 2), rawValue: res.ordersPerYear, unit: 'number' },
          { key: 'daysBetweenOrders', label: 'Cycle Time', value: `${formatNumber(res.daysBetweenOrders, 1)} days`, rawValue: res.daysBetweenOrders, unit: 'days' },
          { key: 'reorderPoint', label: 'Reorder Point (ROP)', value: `${formatNumber(res.reorderPoint, 1)} units`, rawValue: res.reorderPoint, unit: 'units' },
          { key: 'totalRelevantCost', label: 'Annual Inventory Cost', value: c(res.totalRelevantCost), rawValue: res.totalRelevantCost, unit: 'currency', higherIsBetter: false },
        ],
      };
    }

    case 'financial-ratios': {
      const s = {
        revenue: num(inputs, 'revenue', 0),
        cogs: num(inputs, 'cogs', 0),
        operatingExpenses: num(inputs, 'operatingExpenses', 0),
        interestExpense: num(inputs, 'interestExpense', 0),
        netIncome: num(inputs, 'netIncome', 0),
        cash: num(inputs, 'cash', 0),
        accountsReceivable: num(inputs, 'accountsReceivable', 0),
        inventory: num(inputs, 'inventory', 0),
        otherCurrentAssets: num(inputs, 'otherCurrentAssets', 0),
        totalAssets: num(inputs, 'totalAssets', 0),
        currentLiabilities: num(inputs, 'currentLiabilities', 0),
        accountsPayable: num(inputs, 'accountsPayable', 0),
        totalLiabilities: num(inputs, 'totalLiabilities', 0),
        totalEquity: num(inputs, 'totalEquity', 0),
      };
      const res = calculateFinancialRatios(s);
      const findR = (k: string) => res.ratios.find((r) => r.key === k);
      const cr = findR('currentRatio');
      const roe = findR('roe');
      const netM = findR('netMargin');
      const de = findR('debtToEquity');
      return {
        valid: true,
        headlineLabel: 'Return on Equity (ROE)',
        headlineValue: roe?.value != null ? p(roe.value) : 'N/A',
        headlineRaw: roe?.value ?? null,
        assumptions: [
          { key: 'revenue', label: 'Revenue', value: c(s.revenue), rawValue: s.revenue, unit: 'currency' },
          { key: 'netIncome', label: 'Net Income', value: c(s.netIncome), rawValue: s.netIncome, unit: 'currency' },
          { key: 'totalAssets', label: 'Total Assets', value: c(s.totalAssets), rawValue: s.totalAssets, unit: 'currency' },
          { key: 'totalEquity', label: 'Total Equity', value: c(s.totalEquity), rawValue: s.totalEquity, unit: 'currency' },
        ],
        outputs: [
          { key: 'currentRatio', label: 'Current Ratio', value: cr?.value != null ? `${formatNumber(cr.value, 2)}x` : 'N/A', rawValue: cr?.value ?? null, unit: 'ratio', higherIsBetter: true },
          { key: 'quickRatio', label: 'Quick Ratio', value: findR('quickRatio')?.value != null ? `${formatNumber(findR('quickRatio')!.value!, 2)}x` : 'N/A', rawValue: findR('quickRatio')?.value ?? null, unit: 'ratio', higherIsBetter: true },
          { key: 'netMargin', label: 'Net Profit Margin', value: netM?.value != null ? p(netM.value) : 'N/A', rawValue: netM?.value ?? null, unit: 'percent', higherIsBetter: true },
          { key: 'roa', label: 'ROA', value: findR('roa')?.value != null ? p(findR('roa')!.value!) : 'N/A', rawValue: findR('roa')?.value ?? null, unit: 'percent', higherIsBetter: true },
          { key: 'roe', label: 'ROE', value: roe?.value != null ? p(roe.value) : 'N/A', rawValue: roe?.value ?? null, unit: 'percent', higherIsBetter: true },
          { key: 'debtToEquity', label: 'Debt-to-Equity', value: de?.value != null ? `${formatNumber(de.value, 2)}x` : 'N/A', rawValue: de?.value ?? null, unit: 'ratio', higherIsBetter: false },
          { key: 'strongCount', label: 'Strong Health Count', value: `${res.summaryCounts.strong} / ${res.ratios.length}`, rawValue: res.summaryCounts.strong, unit: 'number', higherIsBetter: true },
        ],
      };
    }

    case 'working-capital-ccc': {
      const inp = {
        revenue: num(inputs, 'revenue', 0),
        cogs: num(inputs, 'cogs', 0),
        averageInventory: num(inputs, 'averageInventory', 0),
        averageReceivables: num(inputs, 'averageReceivables', 0),
        averagePayables: num(inputs, 'averagePayables', 0),
        currentAssets: num(inputs, 'currentAssets', 0),
        currentLiabilities: num(inputs, 'currentLiabilities', 0),
      };
      const res = calculateCcc(inp);
      return {
        valid: res.valid,
        error: res.error,
        headlineLabel: 'Net CCC',
        headlineValue: `${formatNumber(res.ccc, 1)} days`,
        headlineRaw: res.valid ? res.ccc : null,
        assumptions: [
          { key: 'revenue', label: 'Annual Revenue', value: c(inp.revenue), rawValue: inp.revenue, unit: 'currency' },
          { key: 'cogs', label: 'Annual COGS', value: c(inp.cogs), rawValue: inp.cogs, unit: 'currency' },
          { key: 'averageInventory', label: 'Avg. Inventory', value: c(inp.averageInventory), rawValue: inp.averageInventory, unit: 'currency' },
          { key: 'averageReceivables', label: 'Avg. Receivables', value: c(inp.averageReceivables), rawValue: inp.averageReceivables, unit: 'currency' },
          { key: 'averagePayables', label: 'Avg. Payables', value: c(inp.averagePayables), rawValue: inp.averagePayables, unit: 'currency' },
        ],
        outputs: [
          { key: 'dio', label: 'DIO (Inventory)', value: `${formatNumber(res.dio, 1)} days`, rawValue: res.dio, unit: 'days', higherIsBetter: false },
          { key: 'dso', label: 'DSO (Receivables)', value: `${formatNumber(res.dso, 1)} days`, rawValue: res.dso, unit: 'days', higherIsBetter: false },
          { key: 'dpo', label: 'DPO (Payables)', value: `${formatNumber(res.dpo, 1)} days`, rawValue: res.dpo, unit: 'days', higherIsBetter: true },
          { key: 'ccc', label: 'Net CCC', value: `${formatNumber(res.ccc, 1)} days`, rawValue: res.ccc, unit: 'days', higherIsBetter: false },
          { key: 'netWorkingCapital', label: 'Net Working Capital', value: c(res.netWorkingCapital), rawValue: res.netWorkingCapital, unit: 'currency', higherIsBetter: true },
          { key: 'status', label: 'Cycle Health', value: res.status, unit: 'text' },
        ],
      };
    }

    case 'wacc': {
      const inp = {
        riskFreeRatePct: num(inputs, 'riskFreeRatePct', 0),
        beta: num(inputs, 'beta', 1),
        equityRiskPremiumPct: num(inputs, 'equityRiskPremiumPct', 0),
        costOfDebtPct: num(inputs, 'costOfDebtPct', 0),
        taxRatePct: num(inputs, 'taxRatePct', 0),
        equityValue: num(inputs, 'equityValue', 0),
        debtValue: num(inputs, 'debtValue', 0),
      };
      const res = calculateWacc(inp);
      return {
        valid: res.valid,
        error: res.error,
        headlineLabel: 'Blended WACC',
        headlineValue: p(res.waccPct),
        headlineRaw: res.valid ? res.waccPct : null,
        assumptions: [
          { key: 'riskFreeRatePct', label: 'Risk-Free Rate', value: p(inp.riskFreeRatePct), rawValue: inp.riskFreeRatePct, unit: 'percent' },
          { key: 'beta', label: 'Beta (β)', value: formatNumber(inp.beta, 2), rawValue: inp.beta, unit: 'number' },
          { key: 'costOfDebtPct', label: 'Pre-Tax Cost of Debt', value: p(inp.costOfDebtPct), rawValue: inp.costOfDebtPct, unit: 'percent' },
          { key: 'taxRatePct', label: 'Tax Rate', value: p(inp.taxRatePct, 1), rawValue: inp.taxRatePct, unit: 'percent' },
          { key: 'equityValue', label: 'Equity (E)', value: c(inp.equityValue), rawValue: inp.equityValue, unit: 'currency' },
          { key: 'debtValue', label: 'Debt (D)', value: c(inp.debtValue), rawValue: inp.debtValue, unit: 'currency' },
        ],
        outputs: [
          { key: 'waccPct', label: 'Blended WACC', value: p(res.waccPct), rawValue: res.waccPct, unit: 'percent', higherIsBetter: false },
          { key: 'costOfEquityPct', label: 'Cost of Equity (Kₑ)', value: p(res.costOfEquityPct), rawValue: res.costOfEquityPct, unit: 'percent', higherIsBetter: false },
          { key: 'afterTaxCostOfDebtPct', label: 'After-Tax Debt (Kᵈ)', value: p(res.afterTaxCostOfDebtPct), rawValue: res.afterTaxCostOfDebtPct, unit: 'percent', higherIsBetter: false },
          { key: 'equityWeight', label: 'Equity Weight', value: p(res.equityWeightPct, 1), rawValue: res.equityWeightPct, unit: 'percent' },
          { key: 'debtWeight', label: 'Debt Weight', value: p(res.debtWeightPct, 1), rawValue: res.debtWeightPct, unit: 'percent' },
        ],
      };
    }

    case 'depreciation': {
      const assetCost = num(inputs, 'assetCost', 0);
      const salvageValue = num(inputs, 'salvageValue', 0);
      const usefulLifeYears = num(inputs, 'usefulLifeYears', 1);
      const res = calculateDepreciation({ assetCost, salvageValue, usefulLifeYears });
      return {
        valid: res.valid,
        error: res.error,
        headlineLabel: 'Depreciable Base',
        headlineValue: c(res.depreciableBase),
        headlineRaw: res.valid ? res.depreciableBase : null,
        assumptions: [
          { key: 'assetCost', label: 'Asset Cost', value: c(assetCost), rawValue: assetCost, unit: 'currency' },
          { key: 'salvageValue', label: 'Salvage Value', value: c(salvageValue), rawValue: salvageValue, unit: 'currency' },
          { key: 'usefulLifeYears', label: 'Useful Life', value: `${formatNumber(usefulLifeYears, 0)} yrs`, rawValue: usefulLifeYears, unit: 'years' },
        ],
        outputs: [
          { key: 'depreciableBase', label: 'Depreciable Base', value: c(res.depreciableBase), rawValue: res.depreciableBase, unit: 'currency' },
          { key: 'slAnnual', label: 'Straight-Line / Yr', value: c(res.slAnnualExpense), rawValue: res.slAnnualExpense, unit: 'currency' },
          { key: 'ddbY1', label: 'DDB Year 1 Expense', value: c(res.rows[0]?.ddbExpense ?? 0), rawValue: res.rows[0]?.ddbExpense ?? 0, unit: 'currency' },
          { key: 'sydY1', label: 'SYD Year 1 Expense', value: c(res.rows[0]?.sydExpense ?? 0), rawValue: res.rows[0]?.sydExpense ?? 0, unit: 'currency' },
        ],
      };
    }

    case 'bond-valuation': {
      const faceValue = num(inputs, 'faceValue', 1000);
      const couponRatePct = num(inputs, 'couponRatePct', 0);
      const yearsToMaturity = num(inputs, 'yearsToMaturity', 1);
      const marketYieldPct = num(inputs, 'marketYieldPct', 0);
      const marketPrice = num(inputs, 'marketPrice', 1000);
      const paymentsPerYear: 1 | 2 = num(inputs, 'paymentsPerYear', 2) === 1 ? 1 : 2;
      const res = calculateBondValuation({
        faceValue,
        couponRatePct,
        yearsToMaturity,
        marketYieldPct,
        marketPrice,
        paymentsPerYear,
      });
      return {
        valid: res.valid,
        error: res.error,
        headlineLabel: 'Intrinsic Bond Price',
        headlineValue: c(res.bondPrice),
        headlineRaw: res.valid ? res.bondPrice : null,
        assumptions: [
          { key: 'faceValue', label: 'Face Value', value: c(faceValue), rawValue: faceValue, unit: 'currency' },
          { key: 'couponRatePct', label: 'Coupon Rate', value: p(couponRatePct), rawValue: couponRatePct, unit: 'percent' },
          { key: 'yearsToMaturity', label: 'Maturity', value: `${formatNumber(yearsToMaturity, 0)} yrs`, rawValue: yearsToMaturity, unit: 'years' },
          { key: 'marketYieldPct', label: 'Required Yield', value: p(marketYieldPct), rawValue: marketYieldPct, unit: 'percent' },
          { key: 'marketPrice', label: 'Observed Price', value: c(marketPrice), rawValue: marketPrice, unit: 'currency' },
        ],
        outputs: [
          { key: 'bondPrice', label: 'Intrinsic Price', value: c(res.bondPrice), rawValue: res.bondPrice, unit: 'currency', higherIsBetter: true },
          { key: 'currentYieldPct', label: 'Current Yield', value: p(res.currentYieldPct), rawValue: res.currentYieldPct, unit: 'percent', higherIsBetter: true },
          { key: 'exactYtmPct', label: 'Exact YTM', value: res.exactYtmPct != null ? p(res.exactYtmPct) : 'N/A', rawValue: res.exactYtmPct, unit: 'percent', higherIsBetter: true },
          { key: 'status', label: 'Price Status', value: res.statusLabel, unit: 'text' },
        ],
      };
    }

    case 'demand-elasticity': {
      const inp = {
        initialPrice: num(inputs, 'initialPrice', 0),
        newPrice: num(inputs, 'newPrice', 0),
        initialQuantity: num(inputs, 'initialQuantity', 0),
        newQuantity: num(inputs, 'newQuantity', 0),
      };
      const res = calculateElasticity(inp);
      return {
        valid: res.valid,
        error: res.error,
        headlineLabel: 'Elasticity (PED)',
        headlineValue: Number.isFinite(res.ped) ? formatNumber(res.ped, 3) : '∞',
        headlineRaw: res.valid && Number.isFinite(res.ped) ? res.ped : null,
        assumptions: [
          { key: 'initialPrice', label: 'Initial Price (P₁)', value: c(inp.initialPrice), rawValue: inp.initialPrice, unit: 'currency' },
          { key: 'newPrice', label: 'New Price (P₂)', value: c(inp.newPrice), rawValue: inp.newPrice, unit: 'currency' },
          { key: 'initialQuantity', label: 'Initial Qty (Q₁)', value: formatNumber(inp.initialQuantity, 0), rawValue: inp.initialQuantity, unit: 'units' },
          { key: 'newQuantity', label: 'New Qty (Q₂)', value: formatNumber(inp.newQuantity, 0), rawValue: inp.newQuantity, unit: 'units' },
        ],
        outputs: [
          { key: 'ped', label: 'PED (Midpoint)', value: Number.isFinite(res.ped) ? formatNumber(res.ped, 3) : '∞', rawValue: Number.isFinite(res.ped) ? res.ped : null, unit: 'number' },
          { key: 'classification', label: 'Classification', value: res.classification, unit: 'text' },
          { key: 'initialRevenue', label: 'Initial Revenue', value: c(res.initialRevenue), rawValue: res.initialRevenue, unit: 'currency' },
          { key: 'newRevenue', label: 'New Revenue', value: c(res.newRevenue), rawValue: res.newRevenue, unit: 'currency', higherIsBetter: true },
          { key: 'revenueDelta', label: 'Revenue Change', value: c(res.revenueDelta, { signed: true }), rawValue: res.revenueDelta, unit: 'currency', higherIsBetter: true },
        ],
      };
    }
  }
}

export interface DeltaInfo {
  diff: number;
  pctDiff: number | null;
  formatted: string;
  direction: 'up' | 'down' | 'flat';
}

export function computeScenarioDelta(
  baselineRaw: number | null | undefined,
  currentRaw: number | null | undefined,
  unit: ScenarioMetricRow['unit'],
  currency: CurrencyCode
): DeltaInfo | null {
  if (
    baselineRaw === null ||
    baselineRaw === undefined ||
    currentRaw === null ||
    currentRaw === undefined ||
    !Number.isFinite(baselineRaw) ||
    !Number.isFinite(currentRaw)
  ) {
    return null;
  }
  const diff = currentRaw - baselineRaw;
  if (Math.abs(diff) < 1e-6) {
    return { diff: 0, pctDiff: 0, formatted: 'No change', direction: 'flat' };
  }
  const pctDiff =
    Math.abs(baselineRaw) > 1e-6 ? (diff / Math.abs(baselineRaw)) * 100 : null;
  const sign = diff > 0 ? '+' : '';

  let formatted = '';
  if (unit === 'currency') {
    formatted = formatCurrency(diff, currency, { signed: true });
  } else if (unit === 'percent') {
    formatted = `${sign}${diff.toFixed(2)} pp`;
  } else if (unit === 'days') {
    formatted = `${sign}${diff.toFixed(1)} d`;
  } else if (unit === 'years') {
    formatted = `${sign}${diff.toFixed(2)} yrs`;
  } else if (unit === 'ratio') {
    formatted = `${sign}${diff.toFixed(2)}x`;
  } else if (unit === 'units') {
    formatted = `${sign}${formatNumber(diff, 1)}`;
  } else {
    formatted = `${sign}${formatNumber(diff, 2)}`;
  }

  return {
    diff,
    pctDiff,
    formatted,
    direction: diff > 0 ? 'up' : 'down',
  };
}
