import type { ToolCategoryId, ToolId } from './tools';

export interface FormulaEntry {
  id: string;
  category: ToolCategoryId;
  toolId: ToolId;
  title: string;
  equation: string;
  variables: { symbol: string; meaning: string }[];
  example?: string;
}

export const FORMULA_LIBRARY: FormulaEntry[] = [
  {
    id: 'emi',
    category: 'A',
    toolId: 'loan-amortization',
    title: 'Loan Monthly Payment (EMI)',
    equation: 'PMT = P × [ r(1 + r)ⁿ ] / [ (1 + r)ⁿ − 1 ]',
    variables: [
      { symbol: 'P', meaning: 'Principal loan amount borrowed' },
      { symbol: 'r', meaning: 'Periodic interest rate (annual rate / 12)' },
      { symbol: 'n', meaning: 'Total number of monthly payments' },
    ],
    example: '$250,000 at 6.5% for 30 yrs → $1,580.17 / month',
  },
  {
    id: 'compound-fv',
    category: 'A',
    toolId: 'compound-interest',
    title: 'Future Value (Lump Sum + Annuity)',
    equation: 'FV = PV(1 + r/m)ᵐᵗ + PMT × [ ((1 + r/m)ᵐᵗ − 1) / (r/m) ]',
    variables: [
      { symbol: 'PV', meaning: 'Initial lump-sum investment' },
      { symbol: 'PMT', meaning: 'Regular contribution per compounding period' },
      { symbol: 'r', meaning: 'Nominal annual interest rate (decimal)' },
      { symbol: 'm', meaning: 'Compounding periods per year' },
      { symbol: 't', meaning: 'Number of years' },
    ],
  },
  {
    id: 'npv',
    category: 'A',
    toolId: 'npv-irr-payback',
    title: 'Net Present Value (NPV)',
    equation: 'NPV = Σ [ CFₜ / (1 + r)ᵗ ]  (for t = 0 to n)',
    variables: [
      { symbol: 'CFₜ', meaning: 'Net cash flow at period t (Year 0 typically negative)' },
      { symbol: 'r', meaning: 'Discount rate / required rate of return' },
      { symbol: 'n', meaning: 'Project lifetime in years' },
    ],
    example: 'Accept project if NPV > 0; reject if NPV < 0.',
  },
  {
    id: 'irr-pi',
    category: 'A',
    toolId: 'npv-irr-payback',
    title: 'Internal Rate of Return (IRR) & Profitability Index',
    equation: '0 = Σ [ CFₜ / (1 + IRR)ᵗ ]   |   PI = PV(Future Inflows) / |CF₀|',
    variables: [
      { symbol: 'IRR', meaning: 'Discount rate that sets NPV equal to zero' },
      { symbol: 'PI', meaning: 'Present value earned per dollar initially invested' },
    ],
  },
  {
    id: 'bep',
    category: 'B',
    toolId: 'break-even',
    title: 'Break-Even Point (Units & Revenue)',
    equation: 'BEP(units) = FC / (P − VC)   |   BEP(rev) = FC / CMR',
    variables: [
      { symbol: 'FC', meaning: 'Total fixed operating costs' },
      { symbol: 'P', meaning: 'Selling price per unit' },
      { symbol: 'VC', meaning: 'Variable cost per unit' },
      { symbol: 'CMR', meaning: 'Contribution Margin Ratio = (P − VC) / P' },
    ],
  },
  {
    id: 'margin-markup',
    category: 'B',
    toolId: 'margin-markup',
    title: 'Gross Margin % vs. Markup %',
    equation: 'Margin % = (Price − Cost) / Price   |   Markup % = (Price − Cost) / Cost',
    variables: [
      { symbol: 'Price', meaning: 'Selling price charged to customer' },
      { symbol: 'Cost', meaning: 'Unit cost of goods sold' },
    ],
    example: 'Markup = Margin / (1 − Margin)',
  },
  {
    id: 'eoq',
    category: 'B',
    toolId: 'eoq-inventory',
    title: 'Economic Order Quantity (EOQ) & Reorder Point',
    equation: 'EOQ = √(2DS / H)   |   ROP = (Daily Demand × Lead Time) + Safety Stock',
    variables: [
      { symbol: 'D', meaning: 'Annual demand in units' },
      { symbol: 'S', meaning: 'Fixed ordering / setup cost per order' },
      { symbol: 'H', meaning: 'Annual holding (carrying) cost per unit' },
    ],
  },
  {
    id: 'liquidity-ratios',
    category: 'C',
    toolId: 'financial-ratios',
    title: 'Liquidity Ratios',
    equation: 'Current = CA / CL   |   Quick = (CA − Inventory) / CL   |   Cash = Cash / CL',
    variables: [
      { symbol: 'CA', meaning: 'Total Current Assets' },
      { symbol: 'CL', meaning: 'Total Current Liabilities' },
    ],
  },
  {
    id: 'profitability-ratios',
    category: 'C',
    toolId: 'financial-ratios',
    title: 'Profitability & Return Ratios',
    equation: 'ROA = Net Income / Total Assets   |   ROE = Net Income / Equity',
    variables: [
      { symbol: 'Net Margin', meaning: 'Net Income / Revenue' },
      { symbol: 'EBIT', meaning: 'Earnings Before Interest and Taxes' },
    ],
  },
  {
    id: 'ccc',
    category: 'C',
    toolId: 'working-capital-ccc',
    title: 'Cash Conversion Cycle (CCC)',
    equation: 'CCC = DIO + DSO − DPO',
    variables: [
      { symbol: 'DIO', meaning: '(Avg Inventory / COGS) × 365 days' },
      { symbol: 'DSO', meaning: '(Avg Receivables / Revenue) × 365 days' },
      { symbol: 'DPO', meaning: '(Avg Payables / COGS) × 365 days' },
    ],
  },
  {
    id: 'wacc',
    category: 'D',
    toolId: 'wacc',
    title: 'WACC & CAPM Cost of Equity',
    equation: 'WACC = (E/V) × Kₑ + (D/V) × Kᵈ × (1 − T)   |   Kₑ = R𝒻 + β × ERP',
    variables: [
      { symbol: 'E, D, V', meaning: 'Market value of Equity, Debt, and Total Capital (E + D)' },
      { symbol: 'R𝒻', meaning: 'Risk-free rate of return' },
      { symbol: 'β', meaning: 'Equity beta (systematic risk)' },
      { symbol: 'ERP', meaning: 'Equity Risk Premium (Rₘ − R𝒻)' },
      { symbol: 'T', meaning: 'Marginal corporate tax rate' },
    ],
  },
  {
    id: 'depreciation',
    category: 'D',
    toolId: 'depreciation',
    title: 'Depreciation Schedules (SL, DDB, SYD)',
    equation: 'SL = (C − S) / n   |   DDBₜ = BVₜ₋₁ × (2/n)   |   SYDₜ = (C − S) × (n − t + 1) / [n(n+1)/2]',
    variables: [
      { symbol: 'C', meaning: 'Initial asset cost' },
      { symbol: 'S', meaning: 'Estimated salvage (residual) value' },
      { symbol: 'n', meaning: 'Useful life in years' },
      { symbol: 'BV', meaning: 'Beginning book value for year t' },
    ],
  },
  {
    id: 'bond-valuation',
    category: 'D',
    toolId: 'bond-valuation',
    title: 'Bond Valuation & Approximate YTM',
    equation: 'P = C × [1 − (1 + y)⁻ⁿ]/y + F/(1 + y)ⁿ   |   YTM ≈ [Cₐ + (F − P)/t] / [(F + P)/2]',
    variables: [
      { symbol: 'F', meaning: 'Face (par) value at maturity' },
      { symbol: 'C', meaning: 'Periodic coupon payment' },
      { symbol: 'y', meaning: 'Yield per compounding period' },
      { symbol: 'n', meaning: 'Total remaining coupon periods' },
    ],
  },
  {
    id: 'ped',
    category: 'E',
    toolId: 'demand-elasticity',
    title: 'Price Elasticity of Demand (Midpoint Method)',
    equation: 'PED = [ (Q₂ − Q₁) / ((Q₂ + Q₁)/2) ] ÷ [ (P₂ − P₁) / ((P₂ + P₁)/2) ]',
    variables: [
      { symbol: 'P₁, P₂', meaning: 'Initial and new unit prices' },
      { symbol: 'Q₁, Q₂', meaning: 'Initial and new quantities demanded' },
    ],
    example: '|PED| > 1 Elastic · |PED| = 1 Unitary · |PED| < 1 Inelastic',
  },
];
