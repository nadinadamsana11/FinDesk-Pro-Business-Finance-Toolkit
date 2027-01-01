export type ToolCategoryId = 'A' | 'B' | 'C' | 'D' | 'E';

export type ToolId =
  | 'loan-amortization'
  | 'compound-interest'
  | 'npv-irr-payback'
  | 'break-even'
  | 'margin-markup'
  | 'eoq-inventory'
  | 'financial-ratios'
  | 'working-capital-ccc'
  | 'wacc'
  | 'depreciation'
  | 'bond-valuation'
  | 'demand-elasticity'
  | 'formula-sheet';

export interface ToolCategory {
  id: ToolCategoryId;
  shortTitle: string;
  title: string;
}

export interface ToolDefinition {
  id: ToolId;
  category: ToolCategoryId;
  name: string;
  shortName: string;
  description: string;
  keywords: string[];
}

export const TOOL_CATEGORIES: ToolCategory[] = [
  { id: 'A', shortTitle: 'TVM & Capital', title: 'Time Value of Money & Capital Budgeting' },
  { id: 'B', shortTitle: 'Operations', title: 'Business Operations & Profitability' },
  { id: 'C', shortTitle: 'Statements', title: 'Financial Statement & Ratio Analysis' },
  { id: 'D', shortTitle: 'Valuation', title: 'Valuation & Corporate Finance' },
  { id: 'E', shortTitle: 'Utilities', title: 'Quick Academic Utilities' },
];

export const TOOLS: ToolDefinition[] = [
  {
    id: 'loan-amortization',
    category: 'A',
    name: 'Loan & Mortgage Amortization Calculator',
    shortName: 'Loan & Mortgage',
    description: 'Compute monthly EMI payments, total interest, principal breakdown, and full amortization schedule.',
    keywords: ['loan', 'mortgage', 'emi', 'amortization', 'interest', 'principal', 'schedule', 'payment'],
  },
  {
    id: 'compound-interest',
    category: 'A',
    name: 'Compound Interest & FV / PV Calculator',
    shortName: 'Compound FV / PV',
    description: 'Solve Future Value or Present Value with lump sums, periodic annuities, and compounding frequencies.',
    keywords: ['compound', 'interest', 'fv', 'pv', 'future value', 'present value', 'annuity', 'tvm', 'ear'],
  },
  {
    id: 'npv-irr-payback',
    category: 'A',
    name: 'NPV, IRR & Payback Period Analyzer',
    shortName: 'NPV, IRR & Payback',
    description: 'Evaluate capital projects with Net Present Value, IRR, Profitability Index, and payback metrics.',
    keywords: ['npv', 'irr', 'payback', 'discounted payback', 'profitability index', 'capital budgeting', 'cash flow'],
  },
  {
    id: 'break-even',
    category: 'B',
    name: 'Break-Even Point (BEP) Analyzer',
    shortName: 'Break-Even (BEP)',
    description: 'Determine break-even units, revenue threshold, contribution margin, and margin of safety.',
    keywords: ['break even', 'bep', 'fixed cost', 'variable cost', 'contribution margin', 'safety margin', 'cvp'],
  },
  {
    id: 'margin-markup',
    category: 'B',
    name: 'Profit Margin, Markup & Discount Calculator',
    shortName: 'Margin & Markup',
    description: 'Convert between cost, selling price, gross margin %, markup %, and promotional discounts.',
    keywords: ['profit', 'margin', 'markup', 'discount', 'cost', 'gross margin', 'pricing', 'retail'],
  },
  {
    id: 'eoq-inventory',
    category: 'B',
    name: 'Inventory Management (EOQ & Reorder Point)',
    shortName: 'EOQ & Reorder Point',
    description: 'Optimize order quantity, ordering frequency, annual inventory cost, and safety-stock reorder point.',
    keywords: ['eoq', 'economic order quantity', 'inventory', 'reorder point', 'rop', 'safety stock', 'holding cost'],
  },
  {
    id: 'financial-ratios',
    category: 'C',
    name: 'Comprehensive Financial Ratio Analyzer',
    shortName: 'Financial Ratios',
    description: 'Analyze liquidity, profitability, solvency, and efficiency ratios from summarized statements.',
    keywords: ['ratios', 'liquidity', 'current ratio', 'quick ratio', 'roa', 'roe', 'debt equity', 'turnover', 'balance sheet'],
  },
  {
    id: 'working-capital-ccc',
    category: 'C',
    name: 'Working Capital & Cash Conversion Cycle',
    shortName: 'Working Capital / CCC',
    description: 'Compute DIO, DSO, DPO, operating cycle, and net cash conversion cycle in days.',
    keywords: ['working capital', 'ccc', 'cash conversion cycle', 'dio', 'dso', 'dpo', 'inventory days', 'receivables'],
  },
  {
    id: 'wacc',
    category: 'D',
    name: 'WACC (Weighted Average Cost of Capital)',
    shortName: 'WACC & CAPM',
    description: 'Calculate CAPM cost of equity, after-tax cost of debt, capital structure weights, and blended WACC.',
    keywords: ['wacc', 'capm', 'cost of equity', 'beta', 'erp', 'cost of debt', 'tax shield', 'capital structure'],
  },
  {
    id: 'depreciation',
    category: 'D',
    name: 'Depreciation Calculator (SL, DDB & SYD)',
    shortName: 'Depreciation Methods',
    description: 'Compare Straight-Line, Double Declining Balance, and Sum-of-the-Years’-Digits schedules side by side.',
    keywords: ['depreciation', 'straight line', 'declining balance', 'ddb', 'syd', 'salvage', 'book value', 'accounting'],
  },
  {
    id: 'bond-valuation',
    category: 'D',
    name: 'Bond Valuation & YTM Calculator',
    shortName: 'Bond & YTM',
    description: 'Value fixed-income bonds, identify discount/premium status, and solve current yield and YTM.',
    keywords: ['bond', 'ytm', 'yield to maturity', 'coupon', 'face value', 'par', 'discount', 'premium', 'duration'],
  },
  {
    id: 'demand-elasticity',
    category: 'E',
    name: 'Unit Price & Elasticity of Demand',
    shortName: 'Demand Elasticity',
    description: 'Compute midpoint Price Elasticity of Demand (PED), elasticity class, and revenue impact.',
    keywords: ['elasticity', 'ped', 'demand', 'midpoint', 'inelastic', 'elastic', 'unitary', 'economics', 'revenue'],
  },
  {
    id: 'formula-sheet',
    category: 'E',
    name: 'Interactive Formula Cheat Sheet',
    shortName: 'Formula Cheat Sheet',
    description: 'Searchable reference of all core finance, accounting, and operations equations with variable keys.',
    keywords: ['formula', 'cheat sheet', 'reference', 'equation', 'definitions', 'study', 'guide', 'exam'],
  },
];

export const TOOL_BY_ID: Record<ToolId, ToolDefinition> = TOOLS.reduce(
  (acc, tool) => {
    acc[tool.id] = tool;
    return acc;
  },
  {} as Record<ToolId, ToolDefinition>
);

export const CATEGORY_BY_ID: Record<ToolCategoryId, ToolCategory> = TOOL_CATEGORIES.reduce(
  (acc, cat) => {
    acc[cat.id] = cat;
    return acc;
  },
  {} as Record<ToolCategoryId, ToolCategory>
);
