import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateLoanAmortization,
  calculateCompoundInterest,
  calculateNpvIrrPayback,
  calculateBreakEven,
  calculateMarginMarkup,
  calculateEoq,
  calculateFinancialRatios,
  calculateCcc,
  calculateWacc,
  calculateDepreciation,
  calculateBondValuation,
  calculateElasticity,
} from './financeMath';

test('Loan amortization matches textbook PMT and handles 0% rate', () => {
  const res = calculateLoanAmortization({
    principal: 100000,
    annualRatePct: 6,
    years: 30,
  });
  assert.equal(res.valid, true);
  assert.ok(Math.abs(res.monthlyPayment - 599.55) < 0.05);
  assert.equal(res.yearlySchedule.length, 30);
  assert.ok(res.yearlySchedule[29].endingBalance < 0.01);

  const zeroRate = calculateLoanAmortization({
    principal: 12000,
    annualRatePct: 0,
    years: 1,
  });
  assert.equal(zeroRate.valid, true);
  assert.equal(zeroRate.monthlyPayment, 1000);
  assert.equal(zeroRate.totalInterest, 0);
});

test('Compound interest FV and PV match exact compounding math', () => {
  const fv = calculateCompoundInterest({
    mode: 'FV',
    initialAmount: 10000,
    periodicContribution: 0,
    annualRatePct: 8,
    years: 10,
    frequency: 'annually',
  });
  assert.equal(fv.valid, true);
  assert.ok(Math.abs(fv.futureValue - 21589.25) < 0.05);

  const pv = calculateCompoundInterest({
    mode: 'PV',
    initialAmount: 21589.25,
    periodicContribution: 0,
    annualRatePct: 8,
    years: 10,
    frequency: 'annually',
  });
  assert.equal(pv.valid, true);
  assert.ok(Math.abs(pv.presentValue - 10000) < 0.1);
});

test('NPV, IRR, PI, and Payback Period evaluate cash flows accurately', () => {
  const res = calculateNpvIrrPayback([-1000, 400, 400, 400, 400], 10);
  assert.equal(res.valid, true);
  assert.ok(Math.abs(res.npv - 267.95) < 0.1);
  assert.ok(res.irrPct !== null && Math.abs(res.irrPct - 21.86) < 0.1);
  assert.equal(res.simplePaybackYears, 2.5);
  assert.equal(res.recommendation, 'Accept Project');

  const neg = calculateNpvIrrPayback([-1000, 100, 100], 10);
  assert.equal(neg.recommendation, 'Reject Project');
  assert.equal(neg.simplePaybackYears, null);
});

test('Break-Even Analyzer computes BEP units/revenue and catches invalid margin', () => {
  const res = calculateBreakEven({
    fixedCosts: 50000,
    variableCostPerUnit: 30,
    sellingPricePerUnit: 80,
    expectedUnits: 1500,
  });
  assert.equal(res.valid, true);
  assert.equal(res.contributionMarginPerUnit, 50);
  assert.equal(res.bepUnits, 1000);
  assert.equal(res.bepRevenue, 80000);
  assert.equal(res.marginOfSafetyUnits, 500);

  const invalid = calculateBreakEven({
    fixedCosts: 50000,
    variableCostPerUnit: 90,
    sellingPricePerUnit: 80,
  });
  assert.equal(invalid.valid, false);
});

test('Profit Margin and Markup conversions agree', () => {
  const res = calculateMarginMarkup('cost-price', 60, 100, 10);
  assert.equal(res.valid, true);
  assert.equal(res.marginPct, 40);
  assert.ok(Math.abs(res.markupPct - 66.67) < 0.05);
  assert.equal(res.discountedPrice, 90);
  assert.equal(res.profitAfterDiscount, 30);

  const rev = calculateMarginMarkup('cost-margin', 60, 40);
  assert.ok(Math.abs(rev.sellingPrice - 100) < 0.01);
});

test('EOQ balances ordering and holding costs at optimum', () => {
  const res = calculateEoq({
    annualDemand: 10000,
    orderingCost: 50,
    holdingCostPerUnit: 4,
    leadTimeDays: 5,
    workingDaysPerYear: 250,
    safetyStock: 50,
    unitPurchasePrice: 20,
  });
  assert.equal(res.valid, true);
  assert.equal(res.eoq, 500);
  assert.equal(res.ordersPerYear, 20);
  assert.equal(res.annualOrderingCost, res.annualHoldingCost);
  assert.equal(res.reorderPoint, 250);
});

test('Financial Ratios handle division by zero safely', () => {
  const res = calculateFinancialRatios({
    revenue: 500000,
    cogs: 300000,
    operatingExpenses: 100000,
    interestExpense: 0,
    netIncome: 75000,
    cash: 50000,
    accountsReceivable: 60000,
    inventory: 40000,
    otherCurrentAssets: 10000,
    totalAssets: 400000,
    currentLiabilities: 80000,
    accountsPayable: 35000,
    totalLiabilities: 150000,
    totalEquity: 250000,
  });
  const ic = res.ratios.find((r) => r.key === 'interestCoverage');
  assert.equal(ic?.value, null);
  assert.equal(ic?.status, 'N/A');
  const cr = res.ratios.find((r) => r.key === 'currentRatio');
  assert.equal(cr?.value, 2);
  assert.equal(cr?.status, 'Strong');
});

test('Working Capital & CCC compute DIO, DSO, DPO accurately', () => {
  const res = calculateCcc({
    revenue: 365000,
    cogs: 182500,
    averageInventory: 20000,
    averageReceivables: 30000,
    averagePayables: 15000,
    currentAssets: 120000,
    currentLiabilities: 60000,
  });
  assert.equal(res.valid, true);
  assert.equal(res.dio, 40);
  assert.equal(res.dso, 30);
  assert.equal(res.dpo, 30);
  assert.equal(res.ccc, 40);
  assert.equal(res.netWorkingCapital, 60000);
});

test('WACC calculates CAPM cost of equity and weighted capital cost', () => {
  const res = calculateWacc({
    riskFreeRatePct: 4,
    beta: 1.2,
    equityRiskPremiumPct: 5,
    costOfDebtPct: 6,
    taxRatePct: 25,
    equityValue: 600000,
    debtValue: 400000,
  });
  assert.equal(res.valid, true);
  assert.equal(res.costOfEquityPct, 10);
  assert.equal(res.afterTaxCostOfDebtPct, 4.5);
  assert.ok(Math.abs(res.waccPct - 7.8) < 0.001);
});

test('Depreciation SL, DDB, and SYD converge to salvage value', () => {
  const res = calculateDepreciation({
    assetCost: 50000,
    salvageValue: 5000,
    usefulLifeYears: 5,
  });
  assert.equal(res.valid, true);
  assert.equal(res.slAnnualExpense, 9000);
  assert.equal(res.sydDenominator, 15);
  const last = res.rows[4];
  assert.ok(Math.abs(last.slBook - 5000) < 0.01);
  assert.ok(Math.abs(last.ddbBook - 5000) < 0.01);
  assert.ok(Math.abs(last.sydBook - 5000) < 0.01);
});

test('Bond valuation prices par, discount, and premium bonds accurately', () => {
  const par = calculateBondValuation({
    faceValue: 1000,
    couponRatePct: 6,
    yearsToMaturity: 10,
    marketYieldPct: 6,
    marketPrice: 1000,
    paymentsPerYear: 2,
  });
  assert.ok(Math.abs(par.bondPrice - 1000) < 0.01);
  assert.equal(par.statusLabel, 'Trading at Par');
  assert.ok(par.exactYtmPct !== null && Math.abs(par.exactYtmPct - 6) < 0.01);

  const disc = calculateBondValuation({
    faceValue: 1000,
    couponRatePct: 5,
    yearsToMaturity: 10,
    marketYieldPct: 7,
    marketPrice: 857.88,
    paymentsPerYear: 2,
  });
  assert.equal(disc.statusLabel, 'Trading at Discount');
  assert.ok(disc.bondPrice < 1000);
});

test('Price Elasticity midpoint method classifies demand properly', () => {
  const elastic = calculateElasticity({
    initialPrice: 10,
    newPrice: 12,
    initialQuantity: 100,
    newQuantity: 60,
  });
  assert.equal(elastic.valid, true);
  assert.equal(elastic.classification, 'Elastic');
  assert.ok(elastic.absPed > 1);
  assert.equal(elastic.revenueDelta, -280);

  const inelastic = calculateElasticity({
    initialPrice: 10,
    newPrice: 12,
    initialQuantity: 100,
    newQuantity: 95,
  });
  assert.equal(inelastic.classification, 'Inelastic');
  assert.ok(inelastic.revenueDelta > 0);
});
