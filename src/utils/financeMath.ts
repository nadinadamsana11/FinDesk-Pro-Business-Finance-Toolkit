export type HealthStatus = 'Strong' | 'Moderate' | 'Risky' | 'N/A';

export interface StepItem {
  label: string;
  formula: string;
  calculation: string;
  result: string;
}

// ============================================================
// 1. Loan & Mortgage Amortization Calculator
// ============================================================
export interface LoanInput {
  principal: number;
  annualRatePct: number;
  years: number;
}

export interface AmortizationMonthRow {
  month: number;
  year: number;
  payment: number;
  principal: number;
  interest: number;
  balance: number;
  cumulativeInterest: number;
}

export interface AmortizationYearRow {
  year: number;
  payment: number;
  principal: number;
  interest: number;
  endingBalance: number;
  cumulativeInterest: number;
}

export interface LoanResult {
  valid: boolean;
  error?: string;
  monthlyPayment: number;
  totalPayment: number;
  totalInterest: number;
  totalMonths: number;
  interestToPrincipalPct: number;
  monthlySchedule: AmortizationMonthRow[];
  yearlySchedule: AmortizationYearRow[];
}

export function calculateLoanAmortization(input: LoanInput): LoanResult {
  const P = Math.max(0, input.principal);
  const annualRate = input.annualRatePct;
  const years = Math.max(0, input.years);
  const n = Math.round(years * 12);

  if (P <= 0 || n <= 0) {
    return {
      valid: false,
      error: 'Enter a loan principal and term greater than zero.',
      monthlyPayment: 0,
      totalPayment: 0,
      totalInterest: 0,
      totalMonths: 0,
      interestToPrincipalPct: 0,
      monthlySchedule: [],
      yearlySchedule: [],
    };
  }

  if (annualRate < 0) {
    return {
      valid: false,
      error: 'Annual interest rate cannot be negative.',
      monthlyPayment: 0,
      totalPayment: 0,
      totalInterest: 0,
      totalMonths: n,
      interestToPrincipalPct: 0,
      monthlySchedule: [],
      yearlySchedule: [],
    };
  }

  const r = annualRate / 100 / 12;
  const monthlyPayment =
    r === 0 ? P / n : (P * (r * Math.pow(1 + r, n))) / (Math.pow(1 + r, n) - 1);

  const cappedMonths = Math.min(n, 600);
  const monthlySchedule: AmortizationMonthRow[] = [];
  const yearlyMap = new Map<number, AmortizationYearRow>();

  let balance = P;
  let cumulativeInterest = 0;

  for (let m = 1; m <= cappedMonths; m++) {
    const interest = balance * r;
    let principalPaid = monthlyPayment - interest;
    let payment = monthlyPayment;
    if (m === cappedMonths || principalPaid > balance) {
      principalPaid = balance;
      payment = principalPaid + interest;
    }
    balance = Math.max(0, balance - principalPaid);
    cumulativeInterest += interest;
    const year = Math.ceil(m / 12);

    monthlySchedule.push({
      month: m,
      year,
      payment,
      principal: principalPaid,
      interest,
      balance,
      cumulativeInterest,
    });

    const existing = yearlyMap.get(year);
    if (existing) {
      existing.payment += payment;
      existing.principal += principalPaid;
      existing.interest += interest;
      existing.endingBalance = balance;
      existing.cumulativeInterest = cumulativeInterest;
    } else {
      yearlyMap.set(year, {
        year,
        payment,
        principal: principalPaid,
        interest,
        endingBalance: balance,
        cumulativeInterest,
      });
    }
  }

  const totalPayment = monthlyPayment * n;
  const totalInterest = Math.max(0, totalPayment - P);

  return {
    valid: true,
    monthlyPayment,
    totalPayment,
    totalInterest,
    totalMonths: n,
    interestToPrincipalPct: P > 0 ? (totalInterest / P) * 100 : 0,
    monthlySchedule,
    yearlySchedule: Array.from(yearlyMap.values()),
  };
}

// ============================================================
// 2. Compound Interest & FV / PV Calculator
// ============================================================
export type CompoundFrequency = 'daily' | 'monthly' | 'quarterly' | 'semi-annually' | 'annually';

export const COMPOUND_FREQUENCY_MAP: Record<CompoundFrequency, { label: string; n: number }> = {
  daily: { label: 'Daily (365/yr)', n: 365 },
  monthly: { label: 'Monthly (12/yr)', n: 12 },
  quarterly: { label: 'Quarterly (4/yr)', n: 4 },
  'semi-annually': { label: 'Semi-Annually (2/yr)', n: 2 },
  annually: { label: 'Annually (1/yr)', n: 1 },
};

export interface CompoundInput {
  mode: 'FV' | 'PV';
  initialAmount: number; // Used as PV in FV mode, or Target FV in PV mode
  periodicContribution: number; // Monthly/periodic contribution matching compounding or per period
  annualRatePct: number;
  years: number;
  frequency: CompoundFrequency;
}

export interface CompoundYearPoint {
  year: number;
  balance: number;
  contributions: number;
  interest: number;
}

export interface CompoundResult {
  valid: boolean;
  error?: string;
  futureValue: number;
  presentValue: number;
  totalContributions: number;
  totalInterest: number;
  effectiveAnnualRatePct: number;
  periodsPerYear: number;
  series: CompoundYearPoint[];
}

export function calculateCompoundInterest(input: CompoundInput): CompoundResult {
  const rAnnual = input.annualRatePct / 100;
  const t = Math.max(0, input.years);
  const m = COMPOUND_FREQUENCY_MAP[input.frequency].n;

  if (t <= 0 || input.annualRatePct < 0) {
    return {
      valid: false,
      error: 'Enter a time horizon greater than zero and a non-negative annual rate.',
      futureValue: 0,
      presentValue: 0,
      totalContributions: 0,
      totalInterest: 0,
      effectiveAnnualRatePct: 0,
      periodsPerYear: m,
      series: [],
    };
  }

  const ratePerPeriod = rAnnual / m;
  const totalPeriods = t * m;
  const ear = (Math.pow(1 + ratePerPeriod, m) - 1) * 100;

  if (input.mode === 'FV') {
    const P = Math.max(0, input.initialAmount);
    const PMT = Math.max(0, input.periodicContribution);

    const fvLump = P * Math.pow(1 + ratePerPeriod, totalPeriods);
    const fvAnnuity =
      ratePerPeriod === 0
        ? PMT * totalPeriods
        : PMT * ((Math.pow(1 + ratePerPeriod, totalPeriods) - 1) / ratePerPeriod);

    const futureValue = fvLump + fvAnnuity;
    const totalContributions = P + PMT * totalPeriods;
    const totalInterest = Math.max(0, futureValue - totalContributions);

    const series: CompoundYearPoint[] = [];
    const maxYear = Math.ceil(t);
    for (let y = 0; y <= maxYear; y++) {
      const yr = Math.min(y, t);
      const periods = yr * m;
      const balLump = P * Math.pow(1 + ratePerPeriod, periods);
      const balAnn =
        ratePerPeriod === 0
          ? PMT * periods
          : PMT * ((Math.pow(1 + ratePerPeriod, periods) - 1) / ratePerPeriod);
      const bal = balLump + balAnn;
      const contrib = P + PMT * periods;
      series.push({
        year: yr,
        balance: bal,
        contributions: contrib,
        interest: Math.max(0, bal - contrib),
      });
    }

    return {
      valid: true,
      futureValue,
      presentValue: P,
      totalContributions,
      totalInterest,
      effectiveAnnualRatePct: ear,
      periodsPerYear: m,
      series,
    };
  }

  // PV Mode: What lump sum today + optional periodic savings reaches target FV?
  const targetFV = Math.max(0, input.initialAmount);
  const PMT = Math.max(0, input.periodicContribution);
  const fvAnnuity =
    ratePerPeriod === 0
      ? PMT * totalPeriods
      : PMT * ((Math.pow(1 + ratePerPeriod, totalPeriods) - 1) / ratePerPeriod);
  const discountFactor = Math.pow(1 + ratePerPeriod, totalPeriods);
  const requiredPV = Math.max(0, (targetFV - fvAnnuity) / discountFactor);
  const totalContributions = requiredPV + PMT * totalPeriods;
  const totalInterest = Math.max(0, targetFV - totalContributions);

  const series: CompoundYearPoint[] = [];
  const maxYear = Math.ceil(t);
  for (let y = 0; y <= maxYear; y++) {
    const yr = Math.min(y, t);
    const periods = yr * m;
    const balLump = requiredPV * Math.pow(1 + ratePerPeriod, periods);
    const balAnn =
      ratePerPeriod === 0
        ? PMT * periods
        : PMT * ((Math.pow(1 + ratePerPeriod, periods) - 1) / ratePerPeriod);
    const bal = balLump + balAnn;
    const contrib = requiredPV + PMT * periods;
    series.push({
      year: yr,
      balance: bal,
      contributions: contrib,
      interest: Math.max(0, bal - contrib),
    });
  }

  return {
    valid: true,
    futureValue: targetFV,
    presentValue: requiredPV,
    totalContributions,
    totalInterest,
    effectiveAnnualRatePct: ear,
    periodsPerYear: m,
    series,
  };
}

// ============================================================
// 3. NPV, IRR & Payback Period Analyzer
// ============================================================
export interface NpvRow {
  year: number;
  cashFlow: number;
  discountFactor: number;
  presentValue: number;
  cumulativeCF: number;
  cumulativePV: number;
}

export interface NpvResult {
  valid: boolean;
  error?: string;
  npv: number;
  irrPct: number | null;
  profitabilityIndex: number | null;
  simplePaybackYears: number | null;
  discountedPaybackYears: number | null;
  totalInflows: number;
  totalPvInflows: number;
  initialOutlay: number;
  recommendation: 'Accept Project' | 'Reject Project' | 'Indifferent';
  rows: NpvRow[];
}

export function computeNpvAtRate(cashFlows: number[], rate: number): number {
  let npv = 0;
  for (let t = 0; t < cashFlows.length; t++) {
    npv += cashFlows[t] / Math.pow(1 + rate, t);
  }
  return npv;
}

function computeIrr(cashFlows: number[]): number | null {
  const hasPositive = cashFlows.some((c) => c > 0);
  const hasNegative = cashFlows.some((c) => c < 0);
  if (!hasPositive || !hasNegative) return null;

  // Try Newton-Raphson first
  let guess = 0.1;
  for (let i = 0; i < 80; i++) {
    let f = 0;
    let df = 0;
    for (let t = 0; t < cashFlows.length; t++) {
      const denom = Math.pow(1 + guess, t);
      f += cashFlows[t] / denom;
      if (t > 0) {
        df += (-t * cashFlows[t]) / Math.pow(1 + guess, t + 1);
      }
    }
    if (!Number.isFinite(f) || !Number.isFinite(df) || Math.abs(df) < 1e-12) break;
    const next = guess - f / df;
    if (!Number.isFinite(next) || next <= -0.9999 || next > 100) break;
    if (Math.abs(next - guess) < 1e-9 && Math.abs(f) < 1e-5) {
      return next * 100;
    }
    guess = next;
  }

  // Fallback bisection across reasonable rate domain
  let lo = -0.95;
  let hi = 10;
  let fLo = computeNpvAtRate(cashFlows, lo);
  let fHi = computeNpvAtRate(cashFlows, hi);

  if (fLo * fHi > 0) {
    // Search grid for a sign change
    const grid = [-0.9, -0.5, -0.2, -0.05, 0, 0.05, 0.1, 0.2, 0.35, 0.5, 1, 2, 5, 10];
    let found = false;
    for (let i = 0; i < grid.length - 1; i++) {
      const a = grid[i];
      const b = grid[i + 1];
      const fa = computeNpvAtRate(cashFlows, a);
      const fb = computeNpvAtRate(cashFlows, b);
      if (fa === 0) return a * 100;
      if (fa * fb < 0) {
        lo = a;
        hi = b;
        fLo = fa;
        fHi = fb;
        found = true;
        break;
      }
    }
    if (!found) return null;
  }

  for (let i = 0; i < 120; i++) {
    const mid = (lo + hi) / 2;
    const fMid = computeNpvAtRate(cashFlows, mid);
    if (Math.abs(fMid) < 1e-7 || Math.abs(hi - lo) < 1e-9) {
      return mid * 100;
    }
    if (fLo * fMid <= 0) {
      hi = mid;
      fHi = fMid;
    } else {
      lo = mid;
      fLo = fMid;
    }
  }
  return ((lo + hi) / 2) * 100;
}

export function calculateNpvIrrPayback(
  cashFlows: number[],
  discountRatePct: number
): NpvResult {
  if (cashFlows.length < 2) {
    return {
      valid: false,
      error: 'Provide at least Year 0 and one future cash flow.',
      npv: 0,
      irrPct: null,
      profitabilityIndex: null,
      simplePaybackYears: null,
      discountedPaybackYears: null,
      totalInflows: 0,
      totalPvInflows: 0,
      initialOutlay: 0,
      recommendation: 'Indifferent',
      rows: [],
    };
  }

  const r = discountRatePct / 100;
  if (r <= -1) {
    return {
      valid: false,
      error: 'Discount rate must be greater than -100%.',
      npv: 0,
      irrPct: null,
      profitabilityIndex: null,
      simplePaybackYears: null,
      discountedPaybackYears: null,
      totalInflows: 0,
      totalPvInflows: 0,
      initialOutlay: 0,
      recommendation: 'Indifferent',
      rows: [],
    };
  }

  const rows: NpvRow[] = [];
  let cumCF = 0;
  let cumPV = 0;
  let totalPvInflows = 0;
  let totalInflows = 0;
  let simplePaybackYears: number | null = null;
  let discountedPaybackYears: number | null = null;

  for (let t = 0; t < cashFlows.length; t++) {
    const cf = cashFlows[t];
    const discountFactor = 1 / Math.pow(1 + r, t);
    const pv = cf * discountFactor;
    const prevCumCF = cumCF;
    const prevCumPV = cumPV;
    cumCF += cf;
    cumPV += pv;

    if (t > 0) {
      totalInflows += cf;
      totalPvInflows += pv;
    }

    if (simplePaybackYears === null && t > 0 && prevCumCF < 0 && cumCF >= 0 && cf > 0) {
      simplePaybackYears = (t - 1) + Math.abs(prevCumCF) / cf;
    }
    if (
      discountedPaybackYears === null &&
      t > 0 &&
      prevCumPV < 0 &&
      cumPV >= 0 &&
      pv > 0
    ) {
      discountedPaybackYears = (t - 1) + Math.abs(prevCumPV) / pv;
    }

    rows.push({
      year: t,
      cashFlow: cf,
      discountFactor,
      presentValue: pv,
      cumulativeCF: cumCF,
      cumulativePV: cumPV,
    });
  }

  const npv = cumPV;
  const initialOutlay = cashFlows[0] < 0 ? Math.abs(cashFlows[0]) : 0;
  const profitabilityIndex =
    initialOutlay > 0 ? totalPvInflows / initialOutlay : null;
  const irrPct = computeIrr(cashFlows);

  const recommendation: NpvResult['recommendation'] =
    npv > 0.01 ? 'Accept Project' : npv < -0.01 ? 'Reject Project' : 'Indifferent';

  return {
    valid: true,
    npv,
    irrPct,
    profitabilityIndex,
    simplePaybackYears,
    discountedPaybackYears,
    totalInflows,
    totalPvInflows,
    initialOutlay,
    recommendation,
    rows,
  };
}

// ============================================================
// 4. Break-Even Point (BEP) Analyzer
// ============================================================
export interface BreakEvenInput {
  fixedCosts: number;
  variableCostPerUnit: number;
  sellingPricePerUnit: number;
  expectedUnits?: number;
}

export interface BreakEvenChartPoint {
  units: number;
  totalRevenue: number;
  totalCost: number;
  fixedCost: number;
  profit: number;
}

export interface BreakEvenResult {
  valid: boolean;
  error?: string;
  contributionMarginPerUnit: number;
  contributionMarginRatioPct: number;
  bepUnits: number;
  bepRevenue: number;
  marginOfSafetyUnits: number;
  marginOfSafetyPct: number;
  profitAtExpected: number;
  chartData: BreakEvenChartPoint[];
}

export function calculateBreakEven(input: BreakEvenInput): BreakEvenResult {
  const FC = Math.max(0, input.fixedCosts);
  const VC = Math.max(0, input.variableCostPerUnit);
  const P = Math.max(0, input.sellingPricePerUnit);

  const cmPerUnit = P - VC;
  if (P <= 0 || cmPerUnit <= 0) {
    return {
      valid: false,
      error:
        P <= 0
          ? 'Selling price per unit must be greater than zero.'
          : 'Selling price per unit must exceed variable cost per unit to achieve break-even.',
      contributionMarginPerUnit: cmPerUnit,
      contributionMarginRatioPct: P > 0 ? (cmPerUnit / P) * 100 : 0,
      bepUnits: Infinity,
      bepRevenue: Infinity,
      marginOfSafetyUnits: 0,
      marginOfSafetyPct: 0,
      profitAtExpected: 0,
      chartData: [],
    };
  }

  const cmRatio = cmPerUnit / P;
  const bepUnits = FC / cmPerUnit;
  const bepRevenue = bepUnits * P;
  const expected = Math.max(0, input.expectedUnits ?? Math.ceil(bepUnits * 1.4));
  const marginOfSafetyUnits = expected - bepUnits;
  const marginOfSafetyPct = expected > 0 ? (marginOfSafetyUnits / expected) * 100 : 0;
  const profitAtExpected = expected * cmPerUnit - FC;

  const maxUnits = Math.max(
    Math.ceil(bepUnits * 2),
    Math.ceil(expected * 1.25),
    10
  );
  const steps = 10;
  const chartData: BreakEvenChartPoint[] = [];
  for (let i = 0; i <= steps; i++) {
    const u = Math.round((maxUnits / steps) * i);
    const rev = u * P;
    const tc = FC + u * VC;
    chartData.push({
      units: u,
      totalRevenue: rev,
      totalCost: tc,
      fixedCost: FC,
      profit: rev - tc,
    });
  }

  return {
    valid: true,
    contributionMarginPerUnit: cmPerUnit,
    contributionMarginRatioPct: cmRatio * 100,
    bepUnits,
    bepRevenue,
    marginOfSafetyUnits,
    marginOfSafetyPct,
    profitAtExpected,
    chartData,
  };
}

// ============================================================
// 5. Profit Margin, Markup & Discount Calculator
// ============================================================
export type MarginSolveMode = 'cost-price' | 'cost-margin' | 'cost-markup' | 'price-margin';

export interface MarginResult {
  valid: boolean;
  error?: string;
  cost: number;
  sellingPrice: number;
  grossProfit: number;
  marginPct: number;
  markupPct: number;
  discountPct: number;
  discountAmount: number;
  discountedPrice: number;
  profitAfterDiscount: number;
  marginAfterDiscountPct: number;
}

export function calculateMarginMarkup(
  mode: MarginSolveMode,
  inputA: number,
  inputB: number,
  discountPct = 0
): MarginResult {
  let cost = 0;
  let sellingPrice = 0;

  if (mode === 'cost-price') {
    cost = inputA;
    sellingPrice = inputB;
  } else if (mode === 'cost-margin') {
    cost = inputA;
    if (inputB >= 100) {
      return {
        valid: false,
        error: 'Gross margin percentage must be less than 100%.',
        cost: 0,
        sellingPrice: 0,
        grossProfit: 0,
        marginPct: 0,
        markupPct: 0,
        discountPct: 0,
        discountAmount: 0,
        discountedPrice: 0,
        profitAfterDiscount: 0,
        marginAfterDiscountPct: 0,
      };
    }
    sellingPrice = cost / (1 - inputB / 100);
  } else if (mode === 'cost-markup') {
    cost = inputA;
    sellingPrice = cost * (1 + inputB / 100);
  } else {
    sellingPrice = inputA;
    cost = sellingPrice * (1 - inputB / 100);
  }

  if (cost <= 0 || sellingPrice <= 0) {
    return {
      valid: false,
      error: 'Cost and selling price must both be greater than zero.',
      cost,
      sellingPrice,
      grossProfit: 0,
      marginPct: 0,
      markupPct: 0,
      discountPct: 0,
      discountAmount: 0,
      discountedPrice: 0,
      profitAfterDiscount: 0,
      marginAfterDiscountPct: 0,
    };
  }

  const grossProfit = sellingPrice - cost;
  const marginPct = (grossProfit / sellingPrice) * 100;
  const markupPct = (grossProfit / cost) * 100;
  const cleanDisc = Math.max(0, Math.min(100, discountPct));
  const discountAmount = sellingPrice * (cleanDisc / 100);
  const discountedPrice = sellingPrice - discountAmount;
  const profitAfterDiscount = discountedPrice - cost;
  const marginAfterDiscountPct =
    discountedPrice > 0 ? (profitAfterDiscount / discountedPrice) * 100 : 0;

  return {
    valid: true,
    cost,
    sellingPrice,
    grossProfit,
    marginPct,
    markupPct,
    discountPct: cleanDisc,
    discountAmount,
    discountedPrice,
    profitAfterDiscount,
    marginAfterDiscountPct,
  };
}

// ============================================================
// 6. Inventory Management (EOQ & Reorder Point)
// ============================================================
export interface EoqInput {
  annualDemand: number;
  orderingCost: number;
  holdingCostPerUnit: number;
  leadTimeDays: number;
  workingDaysPerYear: number;
  safetyStock: number;
  unitPurchasePrice: number;
}

export interface EoqCurvePoint {
  quantity: number;
  orderingCost: number;
  holdingCost: number;
  totalInventoryCost: number;
}

export interface EoqResult {
  valid: boolean;
  error?: string;
  eoq: number;
  ordersPerYear: number;
  daysBetweenOrders: number;
  annualOrderingCost: number;
  annualHoldingCost: number;
  safetyStockHoldingCost: number;
  totalRelevantCost: number;
  totalAnnualCostWithGoods: number;
  dailyDemand: number;
  reorderPoint: number;
  curve: EoqCurvePoint[];
}

export function calculateEoq(input: EoqInput): EoqResult {
  const D = input.annualDemand;
  const S = input.orderingCost;
  const H = input.holdingCostPerUnit;
  const L = Math.max(0, input.leadTimeDays);
  const days = Math.max(1, input.workingDaysPerYear);
  const SS = Math.max(0, input.safetyStock);
  const unitPrice = Math.max(0, input.unitPurchasePrice);

  if (D <= 0 || S <= 0 || H <= 0) {
    return {
      valid: false,
      error: 'Annual demand, ordering cost, and holding cost per unit must be greater than zero.',
      eoq: 0,
      ordersPerYear: 0,
      daysBetweenOrders: 0,
      annualOrderingCost: 0,
      annualHoldingCost: 0,
      safetyStockHoldingCost: 0,
      totalRelevantCost: 0,
      totalAnnualCostWithGoods: 0,
      dailyDemand: 0,
      reorderPoint: 0,
      curve: [],
    };
  }

  const eoq = Math.sqrt((2 * D * S) / H);
  const ordersPerYear = D / eoq;
  const daysBetweenOrders = days / ordersPerYear;
  const annualOrderingCost = (D / eoq) * S;
  const annualHoldingCost = (eoq / 2) * H;
  const safetyStockHoldingCost = SS * H;
  const totalRelevantCost = annualOrderingCost + annualHoldingCost + safetyStockHoldingCost;
  const totalAnnualCostWithGoods = totalRelevantCost + D * unitPrice;
  const dailyDemand = D / days;
  const reorderPoint = dailyDemand * L + SS;

  const curve: EoqCurvePoint[] = [];
  const factors = [0.3, 0.45, 0.6, 0.75, 0.9, 1.0, 1.15, 1.35, 1.6, 1.9, 2.2];
  for (const f of factors) {
    const q = Math.max(1, Math.round(eoq * f));
    const ord = (D / q) * S;
    const hold = (q / 2) * H;
    curve.push({
      quantity: q,
      orderingCost: ord,
      holdingCost: hold,
      totalInventoryCost: ord + hold,
    });
  }

  return {
    valid: true,
    eoq,
    ordersPerYear,
    daysBetweenOrders,
    annualOrderingCost,
    annualHoldingCost,
    safetyStockHoldingCost,
    totalRelevantCost,
    totalAnnualCostWithGoods,
    dailyDemand,
    reorderPoint,
    curve,
  };
}

// ============================================================
// 7. Comprehensive Financial Ratio Analyzer
// ============================================================
export interface FinancialStatementsInput {
  revenue: number;
  cogs: number;
  operatingExpenses: number;
  interestExpense: number;
  netIncome: number;
  cash: number;
  accountsReceivable: number;
  inventory: number;
  otherCurrentAssets: number;
  totalAssets: number;
  currentLiabilities: number;
  accountsPayable: number;
  totalLiabilities: number;
  totalEquity: number;
}

export interface RatioItem {
  key: string;
  category: 'Liquidity' | 'Profitability' | 'Solvency' | 'Efficiency';
  name: string;
  value: number | null;
  unit: 'x' | '%';
  status: HealthStatus;
  benchmark: string;
  interpretation: string;
}

export interface FinancialRatiosResult {
  grossProfit: number;
  ebit: number;
  totalCurrentAssets: number;
  ratios: RatioItem[];
  summaryCounts: { strong: number; moderate: number; risky: number };
}

function safeDiv(num: number, den: number): number | null {
  if (!Number.isFinite(num) || !Number.isFinite(den) || den === 0) return null;
  return num / den;
}

function gradeHigherBetter(
  val: number | null,
  strong: number,
  moderate: number
): HealthStatus {
  if (val === null || !Number.isFinite(val)) return 'N/A';
  if (val >= strong) return 'Strong';
  if (val >= moderate) return 'Moderate';
  return 'Risky';
}

function gradeLowerBetter(
  val: number | null,
  strong: number,
  moderate: number
): HealthStatus {
  if (val === null || !Number.isFinite(val)) return 'N/A';
  if (val < 0) return 'Risky';
  if (val <= strong) return 'Strong';
  if (val <= moderate) return 'Moderate';
  return 'Risky';
}

export function calculateFinancialRatios(
  s: FinancialStatementsInput
): FinancialRatiosResult {
  const grossProfit = s.revenue - s.cogs;
  const ebit = grossProfit - s.operatingExpenses;
  const totalCurrentAssets =
    s.cash + s.accountsReceivable + s.inventory + s.otherCurrentAssets;

  const currentRatio = safeDiv(totalCurrentAssets, s.currentLiabilities);
  const quickRatio = safeDiv(
    totalCurrentAssets - s.inventory,
    s.currentLiabilities
  );
  const cashRatio = safeDiv(s.cash, s.currentLiabilities);

  const grossMargin = safeDiv(grossProfit, s.revenue);
  const opMargin = safeDiv(ebit, s.revenue);
  const netMargin = safeDiv(s.netIncome, s.revenue);
  const roa = safeDiv(s.netIncome, s.totalAssets);
  const roe = safeDiv(s.netIncome, s.totalEquity);

  const debtToEquity = safeDiv(s.totalLiabilities, s.totalEquity);
  const debtToAssets = safeDiv(s.totalLiabilities, s.totalAssets);
  const interestCoverage = safeDiv(ebit, s.interestExpense);

  const invTurnover = safeDiv(s.cogs, s.inventory);
  const assetTurnover = safeDiv(s.revenue, s.totalAssets);
  const recTurnover = safeDiv(s.revenue, s.accountsReceivable);

  const ratios: RatioItem[] = [
    // Liquidity
    {
      key: 'currentRatio',
      category: 'Liquidity',
      name: 'Current Ratio',
      value: currentRatio,
      unit: 'x',
      status: gradeHigherBetter(currentRatio, 2.0, 1.2),
      benchmark: 'Strong >= 2.0x · Mod >= 1.2x',
      interpretation: 'Ability to pay short-term obligations with current assets.',
    },
    {
      key: 'quickRatio',
      category: 'Liquidity',
      name: 'Quick (Acid-Test) Ratio',
      value: quickRatio,
      unit: 'x',
      status: gradeHigherBetter(quickRatio, 1.2, 0.8),
      benchmark: 'Strong >= 1.2x · Mod >= 0.8x',
      interpretation: 'Immediate liquidity excluding less-liquid inventory.',
    },
    {
      key: 'cashRatio',
      category: 'Liquidity',
      name: 'Cash Ratio',
      value: cashRatio,
      unit: 'x',
      status: gradeHigherBetter(cashRatio, 0.5, 0.2),
      benchmark: 'Strong >= 0.5x · Mod >= 0.2x',
      interpretation: 'Capacity to settle current liabilities using cash alone.',
    },
    // Profitability
    {
      key: 'grossMargin',
      category: 'Profitability',
      name: 'Gross Profit Margin',
      value: grossMargin !== null ? grossMargin * 100 : null,
      unit: '%',
      status: gradeHigherBetter(grossMargin !== null ? grossMargin * 100 : null, 40, 20),
      benchmark: 'Strong >= 40% · Mod >= 20%',
      interpretation: 'Share of revenue retained after direct cost of goods sold.',
    },
    {
      key: 'opMargin',
      category: 'Profitability',
      name: 'Operating Margin',
      value: opMargin !== null ? opMargin * 100 : null,
      unit: '%',
      status: gradeHigherBetter(opMargin !== null ? opMargin * 100 : null, 18, 8),
      benchmark: 'Strong >= 18% · Mod >= 8%',
      interpretation: 'Core operating profit earned per dollar of revenue.',
    },
    {
      key: 'netMargin',
      category: 'Profitability',
      name: 'Net Profit Margin',
      value: netMargin !== null ? netMargin * 100 : null,
      unit: '%',
      status: gradeHigherBetter(netMargin !== null ? netMargin * 100 : null, 12, 5),
      benchmark: 'Strong >= 12% · Mod >= 5%',
      interpretation: 'Bottom-line profit remaining after all expenses and taxes.',
    },
    {
      key: 'roa',
      category: 'Profitability',
      name: 'Return on Assets (ROA)',
      value: roa !== null ? roa * 100 : null,
      unit: '%',
      status: gradeHigherBetter(roa !== null ? roa * 100 : null, 8, 4),
      benchmark: 'Strong >= 8% · Mod >= 4%',
      interpretation: 'Efficiency at generating earnings from total assets.',
    },
    {
      key: 'roe',
      category: 'Profitability',
      name: 'Return on Equity (ROE)',
      value: roe !== null ? roe * 100 : null,
      unit: '%',
      status: gradeHigherBetter(roe !== null ? roe * 100 : null, 15, 8),
      benchmark: 'Strong >= 15% · Mod >= 8%',
      interpretation: 'Profit returned relative to shareholders’ equity.',
    },
    // Solvency
    {
      key: 'debtToEquity',
      category: 'Solvency',
      name: 'Debt-to-Equity',
      value: debtToEquity,
      unit: 'x',
      status: gradeLowerBetter(debtToEquity, 1.0, 2.0),
      benchmark: 'Strong <= 1.0x · Mod <= 2.0x',
      interpretation: 'Total liabilities relative to shareholders’ equity buffer.',
    },
    {
      key: 'debtToAssets',
      category: 'Solvency',
      name: 'Debt-to-Assets',
      value: debtToAssets !== null ? debtToAssets * 100 : null,
      unit: '%',
      status: gradeLowerBetter(debtToAssets !== null ? debtToAssets * 100 : null, 45, 65),
      benchmark: 'Strong <= 45% · Mod <= 65%',
      interpretation: 'Percentage of total assets financed through liabilities.',
    },
    {
      key: 'interestCoverage',
      category: 'Solvency',
      name: 'Interest Coverage Ratio',
      value: interestCoverage,
      unit: 'x',
      status: gradeHigherBetter(interestCoverage, 5.0, 2.0),
      benchmark: 'Strong >= 5.0x · Mod >= 2.0x',
      interpretation: 'How many times EBIT covers annual interest expense.',
    },
    // Efficiency
    {
      key: 'invTurnover',
      category: 'Efficiency',
      name: 'Inventory Turnover',
      value: invTurnover,
      unit: 'x',
      status: gradeHigherBetter(invTurnover, 6.0, 3.0),
      benchmark: 'Strong >= 6.0x · Mod >= 3.0x',
      interpretation: 'Times inventory is sold and replaced over the year.',
    },
    {
      key: 'assetTurnover',
      category: 'Efficiency',
      name: 'Asset Turnover',
      value: assetTurnover,
      unit: 'x',
      status: gradeHigherBetter(assetTurnover, 1.2, 0.7),
      benchmark: 'Strong >= 1.2x · Mod >= 0.7x',
      interpretation: 'Revenue generated per unit of total assets invested.',
    },
    {
      key: 'recTurnover',
      category: 'Efficiency',
      name: 'Receivables Turnover',
      value: recTurnover,
      unit: 'x',
      status: gradeHigherBetter(recTurnover, 8.0, 4.0),
      benchmark: 'Strong >= 8.0x · Mod >= 4.0x',
      interpretation: 'Speed of collecting credit sales from customers.',
    },
  ];

  const summaryCounts = ratios.reduce(
    (acc, r) => {
      if (r.status === 'Strong') acc.strong++;
      else if (r.status === 'Moderate') acc.moderate++;
      else if (r.status === 'Risky') acc.risky++;
      return acc;
    },
    { strong: 0, moderate: 0, risky: 0 }
  );

  return { grossProfit, ebit, totalCurrentAssets, ratios, summaryCounts };
}

// ============================================================
// 8. Working Capital & Cash Conversion Cycle (CCC)
// ============================================================
export interface CccInput {
  revenue: number;
  cogs: number;
  averageInventory: number;
  averageReceivables: number;
  averagePayables: number;
  currentAssets: number;
  currentLiabilities: number;
}

export interface CccResult {
  valid: boolean;
  error?: string;
  dio: number;
  dso: number;
  dpo: number;
  ccc: number;
  operatingCycle: number;
  netWorkingCapital: number;
  status: HealthStatus;
}

export function calculateCcc(input: CccInput): CccResult {
  if (input.revenue <= 0 || input.cogs <= 0) {
    return {
      valid: false,
      error: 'Annual revenue and COGS must be greater than zero.',
      dio: 0,
      dso: 0,
      dpo: 0,
      ccc: 0,
      operatingCycle: 0,
      netWorkingCapital: input.currentAssets - input.currentLiabilities,
      status: 'N/A',
    };
  }

  const dio = (Math.max(0, input.averageInventory) / input.cogs) * 365;
  const dso = (Math.max(0, input.averageReceivables) / input.revenue) * 365;
  const dpo = (Math.max(0, input.averagePayables) / input.cogs) * 365;
  const operatingCycle = dio + dso;
  const ccc = operatingCycle - dpo;
  const netWorkingCapital = input.currentAssets - input.currentLiabilities;

  const status: HealthStatus =
    ccc <= 30 ? 'Strong' : ccc <= 75 ? 'Moderate' : 'Risky';

  return {
    valid: true,
    dio,
    dso,
    dpo,
    ccc,
    operatingCycle,
    netWorkingCapital,
    status,
  };
}

// ============================================================
// 9. WACC (Weighted Average Cost of Capital) Calculator
// ============================================================
export interface WaccInput {
  riskFreeRatePct: number;
  beta: number;
  equityRiskPremiumPct: number;
  costOfDebtPct: number;
  taxRatePct: number;
  equityValue: number;
  debtValue: number;
}

export interface WaccResult {
  valid: boolean;
  error?: string;
  costOfEquityPct: number;
  afterTaxCostOfDebtPct: number;
  totalCapital: number;
  equityWeightPct: number;
  debtWeightPct: number;
  waccPct: number;
  equityContributionPct: number;
  debtContributionPct: number;
}

export function calculateWacc(input: WaccInput): WaccResult {
  const E = Math.max(0, input.equityValue);
  const D = Math.max(0, input.debtValue);
  const totalCapital = E + D;

  if (totalCapital <= 0) {
    return {
      valid: false,
      error: 'Total capital (Equity + Debt) must be greater than zero.',
      costOfEquityPct: 0,
      afterTaxCostOfDebtPct: 0,
      totalCapital: 0,
      equityWeightPct: 0,
      debtWeightPct: 0,
      waccPct: 0,
      equityContributionPct: 0,
      debtContributionPct: 0,
    };
  }

  const taxRate = Math.max(0, Math.min(100, input.taxRatePct)) / 100;
  const costOfEquityPct =
    input.riskFreeRatePct + input.beta * input.equityRiskPremiumPct;
  const afterTaxCostOfDebtPct = input.costOfDebtPct * (1 - taxRate);

  const wE = E / totalCapital;
  const wD = D / totalCapital;
  const equityContributionPct = wE * costOfEquityPct;
  const debtContributionPct = wD * afterTaxCostOfDebtPct;
  const waccPct = equityContributionPct + debtContributionPct;

  return {
    valid: true,
    costOfEquityPct,
    afterTaxCostOfDebtPct,
    totalCapital,
    equityWeightPct: wE * 100,
    debtWeightPct: wD * 100,
    waccPct,
    equityContributionPct,
    debtContributionPct,
  };
}

// ============================================================
// 10. Depreciation Calculator (SL, DDB, SYD)
// ============================================================
export interface DepreciationInput {
  assetCost: number;
  salvageValue: number;
  usefulLifeYears: number;
}

export interface DepreciationRow {
  year: number;
  slExpense: number;
  slAccum: number;
  slBook: number;
  ddbExpense: number;
  ddbAccum: number;
  ddbBook: number;
  sydExpense: number;
  sydAccum: number;
  sydBook: number;
}

export interface DepreciationResult {
  valid: boolean;
  error?: string;
  depreciableBase: number;
  slAnnualExpense: number;
  sydDenominator: number;
  ddbRatePct: number;
  rows: DepreciationRow[];
}

export function calculateDepreciation(input: DepreciationInput): DepreciationResult {
  const cost = Math.max(0, input.assetCost);
  const salvage = Math.max(0, input.salvageValue);
  const life = Math.round(Math.max(0, input.usefulLifeYears));

  if (cost <= 0 || life <= 0 || salvage >= cost) {
    return {
      valid: false,
      error:
        salvage >= cost
          ? 'Salvage value must be strictly less than asset cost.'
          : 'Asset cost and useful life must be greater than zero.',
      depreciableBase: 0,
      slAnnualExpense: 0,
      sydDenominator: 0,
      ddbRatePct: 0,
      rows: [],
    };
  }

  const cappedLife = Math.min(life, 40);
  const depreciableBase = cost - salvage;
  const slAnnualExpense = depreciableBase / cappedLife;
  const sydDenominator = (cappedLife * (cappedLife + 1)) / 2;
  const ddbRate = 2 / cappedLife;

  const rows: DepreciationRow[] = [];
  let slAccum = 0;
  let ddbAccum = 0;
  let sydAccum = 0;
  let slBook = cost;
  let ddbBook = cost;
  let sydBook = cost;

  for (let y = 1; y <= cappedLife; y++) {
    // Straight-line
    const slExp = slAnnualExpense;
    slAccum += slExp;
    slBook = Math.max(salvage, cost - slAccum);

    // Double Declining Balance (never drop below salvage)
    let ddbExp = ddbBook * ddbRate;
    if (y === cappedLife) {
      ddbExp = Math.max(0, ddbBook - salvage);
    } else if (ddbBook - ddbExp < salvage) {
      ddbExp = Math.max(0, ddbBook - salvage);
    }
    ddbAccum += ddbExp;
    ddbBook = Math.max(salvage, cost - ddbAccum);

    // Sum-of-the-Years'-Digits
    const remaining = cappedLife - y + 1;
    const sydExp = depreciableBase * (remaining / sydDenominator);
    sydAccum += sydExp;
    sydBook = Math.max(salvage, cost - sydAccum);

    rows.push({
      year: y,
      slExpense: slExp,
      slAccum,
      slBook,
      ddbExpense: ddbExp,
      ddbAccum,
      ddbBook,
      sydExpense: sydExp,
      sydAccum,
      sydBook,
    });
  }

  return {
    valid: true,
    depreciableBase,
    slAnnualExpense,
    sydDenominator,
    ddbRatePct: ddbRate * 100,
    rows,
  };
}

// ============================================================
// 11. Bond Valuation & YTM Calculator
// ============================================================
export interface BondInput {
  faceValue: number;
  couponRatePct: number;
  yearsToMaturity: number;
  marketYieldPct: number; // Used for pricing
  marketPrice: number; // Used for YTM calculation
  paymentsPerYear: 1 | 2;
}

export interface BondCurvePoint {
  yieldPct: number;
  price: number;
}

export interface BondResult {
  valid: boolean;
  error?: string;
  bondPrice: number;
  annualCoupon: number;
  periodCoupon: number;
  currentYieldPct: number;
  approxYtmPct: number | null;
  exactYtmPct: number | null;
  statusLabel: 'Trading at Discount' | 'Trading at Par' | 'Trading at Premium';
  priceCurve: BondCurvePoint[];
}

export function priceBond(
  faceValue: number,
  couponRatePct: number,
  years: number,
  yieldPct: number,
  freq: 1 | 2
): number {
  const n = Math.round(years * freq);
  const c = (faceValue * (couponRatePct / 100)) / freq;
  const y = yieldPct / 100 / freq;
  if (n <= 0) return faceValue;
  if (Math.abs(y) < 1e-9) {
    return c * n + faceValue;
  }
  const pvCoupons = c * ((1 - Math.pow(1 + y, -n)) / y);
  const pvFace = faceValue / Math.pow(1 + y, n);
  return pvCoupons + pvFace;
}

function solveBondYtm(
  faceValue: number,
  couponRatePct: number,
  years: number,
  marketPrice: number,
  freq: 1 | 2
): number | null {
  if (marketPrice <= 0 || faceValue <= 0 || years <= 0) return null;
  let lo = -5;
  let hi = 80;
  let fLo = priceBond(faceValue, couponRatePct, years, lo, freq) - marketPrice;
  let fHi = priceBond(faceValue, couponRatePct, years, hi, freq) - marketPrice;
  if (fLo * fHi > 0) return null;

  for (let i = 0; i < 100; i++) {
    const mid = (lo + hi) / 2;
    const fMid = priceBond(faceValue, couponRatePct, years, mid, freq) - marketPrice;
    if (Math.abs(fMid) < 1e-6 || Math.abs(hi - lo) < 1e-8) return mid;
    if (fLo * fMid <= 0) {
      hi = mid;
      fHi = fMid;
    } else {
      lo = mid;
      fLo = fMid;
    }
  }
  return (lo + hi) / 2;
}

export function calculateBondValuation(input: BondInput): BondResult {
  const F = input.faceValue;
  const t = input.yearsToMaturity;
  const freq = input.paymentsPerYear;

  if (F <= 0 || t <= 0 || input.marketYieldPct < 0 || input.couponRatePct < 0) {
    return {
      valid: false,
      error: 'Face value and years to maturity must be positive; rates cannot be negative.',
      bondPrice: 0,
      annualCoupon: 0,
      periodCoupon: 0,
      currentYieldPct: 0,
      approxYtmPct: null,
      exactYtmPct: null,
      statusLabel: 'Trading at Par',
      priceCurve: [],
    };
  }

  const annualCoupon = F * (input.couponRatePct / 100);
  const periodCoupon = annualCoupon / freq;
  const bondPrice = priceBond(F, input.couponRatePct, t, input.marketYieldPct, freq);
  const currentPriceRef = input.marketPrice > 0 ? input.marketPrice : bondPrice;
  const currentYieldPct = currentPriceRef > 0 ? (annualCoupon / currentPriceRef) * 100 : 0;

  const avgPrice = (F + currentPriceRef) / 2;
  const approxYtmPct =
    avgPrice > 0 ? ((annualCoupon + (F - currentPriceRef) / t) / avgPrice) * 100 : null;
  const exactYtmPct = solveBondYtm(F, input.couponRatePct, t, currentPriceRef, freq);

  const diff = bondPrice - F;
  const statusLabel: BondResult['statusLabel'] =
    Math.abs(diff) < 0.5
      ? 'Trading at Par'
      : diff > 0
      ? 'Trading at Premium'
      : 'Trading at Discount';

  const priceCurve: BondCurvePoint[] = [];
  for (let y = 0; y <= 16; y += 1) {
    priceCurve.push({
      yieldPct: y,
      price: priceBond(F, input.couponRatePct, t, y, freq),
    });
  }

  return {
    valid: true,
    bondPrice,
    annualCoupon,
    periodCoupon,
    currentYieldPct,
    approxYtmPct,
    exactYtmPct,
    statusLabel,
    priceCurve,
  };
}

// ============================================================
// 12. Unit Price & Elasticity of Demand (Midpoint Method)
// ============================================================
export interface ElasticityInput {
  initialPrice: number;
  newPrice: number;
  initialQuantity: number;
  newQuantity: number;
}

export interface ElasticityResult {
  valid: boolean;
  error?: string;
  ped: number;
  absPed: number;
  pctChangeQ: number;
  pctChangeP: number;
  classification:
    | 'Perfectly Inelastic'
    | 'Inelastic'
    | 'Unitary Elastic'
    | 'Elastic'
    | 'Perfectly Elastic';
  initialRevenue: number;
  newRevenue: number;
  revenueDelta: number;
  revenueDeltaPct: number;
  pricingInsight: string;
}

export function calculateElasticity(input: ElasticityInput): ElasticityResult {
  const { initialPrice: p1, newPrice: p2, initialQuantity: q1, newQuantity: q2 } = input;

  if (p1 <= 0 || p2 <= 0 || q1 < 0 || q2 < 0) {
    return {
      valid: false,
      error: 'Prices must be greater than zero and quantities cannot be negative.',
      ped: 0,
      absPed: 0,
      pctChangeQ: 0,
      pctChangeP: 0,
      classification: 'Unitary Elastic',
      initialRevenue: 0,
      newRevenue: 0,
      revenueDelta: 0,
      revenueDeltaPct: 0,
      pricingInsight: '',
    };
  }

  const avgQ = (q1 + q2) / 2;
  const avgP = (p1 + p2) / 2;

  if (avgQ === 0 || avgP === 0) {
    return {
      valid: false,
      error: 'Average price and quantity must be non-zero.',
      ped: 0,
      absPed: 0,
      pctChangeQ: 0,
      pctChangeP: 0,
      classification: 'Unitary Elastic',
      initialRevenue: 0,
      newRevenue: 0,
      revenueDelta: 0,
      revenueDeltaPct: 0,
      pricingInsight: '',
    };
  }

  const pctChangeQ = ((q2 - q1) / avgQ) * 100;
  const pctChangeP = ((p2 - p1) / avgP) * 100;

  const initialRevenue = p1 * q1;
  const newRevenue = p2 * q2;
  const revenueDelta = newRevenue - initialRevenue;
  const revenueDeltaPct =
    initialRevenue > 0 ? (revenueDelta / initialRevenue) * 100 : 0;

  if (p2 === p1) {
    return {
      valid: true,
      ped: q2 === q1 ? 0 : Infinity,
      absPed: q2 === q1 ? 0 : Infinity,
      pctChangeQ,
      pctChangeP: 0,
      classification: q2 === q1 ? 'Perfectly Inelastic' : 'Perfectly Elastic',
      initialRevenue,
      newRevenue,
      revenueDelta,
      revenueDeltaPct,
      pricingInsight:
        q2 === q1
          ? 'Price did not change; adjust the new price to evaluate elasticity.'
          : 'Quantity shifted with zero price change (perfectly elastic response).',
    };
  }

  const ped = pctChangeQ / pctChangeP;
  const absPed = Math.abs(ped);

  let classification: ElasticityResult['classification'] = 'Unitary Elastic';
  let pricingInsight = '';

  if (absPed === 0) {
    classification = 'Perfectly Inelastic';
    pricingInsight = 'Quantity demanded is unaffected by price changes; higher prices raise revenue directly.';
  } else if (Math.abs(absPed - 1) < 0.02) {
    classification = 'Unitary Elastic';
    pricingInsight = 'Percentage changes in price and quantity offset each other; total revenue stays nearly flat.';
  } else if (absPed > 1) {
    classification = 'Elastic';
    pricingInsight = 'Demand is price-sensitive. Lowering price increases total revenue, while raising price reduces it.';
  } else {
    classification = 'Inelastic';
    pricingInsight = 'Demand is relatively insensitive to price. Raising price increases total revenue, while discounting erodes it.';
  }

  return {
    valid: true,
    ped,
    absPed,
    pctChangeQ,
    pctChangeP,
    classification,
    initialRevenue,
    newRevenue,
    revenueDelta,
    revenueDeltaPct,
    pricingInsight,
  };
}
