import test from 'node:test';
import assert from 'node:assert/strict';
import {
  STARTER_SCENARIOS,
  computeScenarioDelta,
  evaluateScenarioSnapshot,
} from './scenarioEngine';

test('evaluateScenarioSnapshot computes accurate Loan Amortization scenarios', () => {
  const base = evaluateScenarioSnapshot(
    'loan-amortization',
    { principal: '250000', annualRatePct: '6.5', years: '30' },
    'USD'
  );
  const low = evaluateScenarioSnapshot(
    'loan-amortization',
    { principal: '250000', annualRatePct: '5.5', years: '30' },
    'USD'
  );
  assert.equal(base.valid, true);
  assert.equal(low.valid, true);
  assert.ok((base.headlineRaw ?? 0) > (low.headlineRaw ?? 0));

  const delta = computeScenarioDelta(base.headlineRaw, low.headlineRaw, 'currency', 'USD');
  assert.ok(delta !== null && delta.direction === 'down');
  assert.ok(delta.formatted.startsWith('-$'));
});

test('evaluateScenarioSnapshot covers all starter scenarios validly', () => {
  for (const s of STARTER_SCENARIOS) {
    const snap = evaluateScenarioSnapshot(s.toolId, s.inputs, 'USD');
    assert.equal(snap.valid, true, `Starter scenario ${s.name} should be valid`);
    assert.ok(snap.assumptions.length >= 3);
    assert.ok(snap.outputs.length >= 3);
  }
});

test('evaluateScenarioSnapshot handles WACC, BEP, Bond, and Elasticity', () => {
  const wacc = evaluateScenarioSnapshot(
    'wacc',
    {
      riskFreeRatePct: '4',
      beta: '1.2',
      equityRiskPremiumPct: '5',
      costOfDebtPct: '6',
      taxRatePct: '25',
      equityValue: '600000',
      debtValue: '400000',
    },
    'LKR'
  );
  assert.equal(wacc.valid, true);
  assert.equal(wacc.headlineValue, '7.80%');

  const bep = evaluateScenarioSnapshot(
    'break-even',
    { fixedCosts: '50000', variableCostPerUnit: '30', sellingPricePerUnit: '80', expectedUnits: '1500' },
    'USD'
  );
  assert.equal(bep.valid, true);
  assert.equal(bep.outputs.find((o) => o.key === 'bepUnits')?.rawValue, 1000);

  const bond = evaluateScenarioSnapshot(
    'bond-valuation',
    { faceValue: '1000', couponRatePct: '6', yearsToMaturity: '10', marketYieldPct: '6', marketPrice: '1000', paymentsPerYear: '2' },
    'EUR'
  );
  assert.equal(bond.valid, true);
  assert.ok(bond.outputs.find((o) => o.key === 'status')?.value === 'Trading at Par');

  const ped = evaluateScenarioSnapshot(
    'demand-elasticity',
    { initialPrice: '10', newPrice: '12', initialQuantity: '100', newQuantity: '60' },
    'GBP'
  );
  assert.equal(ped.valid, true);
  assert.equal(ped.outputs.find((o) => o.key === 'classification')?.value, 'Elastic');
});

test('computeScenarioDelta handles flat, missing, and percentage-point differences', () => {
  const flat = computeScenarioDelta(100, 100, 'currency', 'USD');
  assert.equal(flat?.direction, 'flat');
  assert.equal(flat?.formatted, 'No change');

  const pp = computeScenarioDelta(6.5, 5.75, 'percent', 'USD');
  assert.equal(pp?.direction, 'down');
  assert.equal(pp?.formatted, '-0.75 pp');

  const missing = computeScenarioDelta(null, 50, 'number', 'USD');
  assert.equal(missing, null);
});
