import { useCallback, useEffect, useState } from 'react';
import { Header } from './components/Layout/Header';
import { Sidebar } from './components/Layout/Sidebar';
import { FormulaModal } from './components/Modals/FormulaModal';
import { BondValuation } from './components/Tools/BondValuation';
import { BreakEvenAnalyzer } from './components/Tools/BreakEvenAnalyzer';
import { CompoundInterest } from './components/Tools/CompoundInterest';
import { DemandElasticity } from './components/Tools/DemandElasticity';
import { DepreciationCalculator } from './components/Tools/DepreciationCalculator';
import { EoqInventory } from './components/Tools/EoqInventory';
import { FinancialRatios } from './components/Tools/FinancialRatios';
import { FormulaCheatSheet } from './components/Tools/FormulaCheatSheet';
import { LoanAmortization } from './components/Tools/LoanAmortization';
import { MarginMarkupDiscount } from './components/Tools/MarginMarkupDiscount';
import { NpvIrrPayback } from './components/Tools/NpvIrrPayback';
import { WaccCalculator } from './components/Tools/WaccCalculator';
import { WorkingCapitalCcc } from './components/Tools/WorkingCapitalCcc';
import { TOOL_BY_ID, type ToolId } from './data/tools';
import { CURRENCIES, type CurrencyCode } from './utils/formatters';

const STORAGE_KEYS = {
  activeTool: 'findesk_pro_active_tool',
  currency: 'findesk_pro_currency',
  favorites: 'findesk_pro_favorites',
  recent: 'findesk_pro_recent',
  sidebarCollapsed: 'findesk_pro_sidebar_collapsed',
};

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [activeTool, setActiveTool] = useState<ToolId>(() => {
    const saved = loadJson<string>(STORAGE_KEYS.activeTool, 'loan-amortization');
    return saved in TOOL_BY_ID ? (saved as ToolId) : 'loan-amortization';
  });

  const [currency, setCurrency] = useState<CurrencyCode>(() => {
    const saved = loadJson<string>(STORAGE_KEYS.currency, 'USD');
    return saved in CURRENCIES ? (saved as CurrencyCode) : 'USD';
  });

  const [favorites, setFavorites] = useState<ToolId[]>(() => {
    const saved = loadJson<string[]>(STORAGE_KEYS.favorites, ['npv-irr-payback', 'wacc']);
    return Array.isArray(saved)
      ? saved.filter((id): id is ToolId => id in TOOL_BY_ID)
      : [];
  });

  const [recentTools, setRecentTools] = useState<ToolId[]>(() => {
    const saved = loadJson<string[]>(STORAGE_KEYS.recent, ['loan-amortization']);
    return Array.isArray(saved)
      ? saved.filter((id): id is ToolId => id in TOOL_BY_ID)
      : ['loan-amortization'];
  });

  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() =>
    loadJson<boolean>(STORAGE_KEYS.sidebarCollapsed, false)
  );
  const [mobileOpen, setMobileOpen] = useState(false);
  const [formulaModalOpen, setFormulaModalOpen] = useState(false);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.activeTool, JSON.stringify(activeTool));
    } catch {
      // Ignore storage quota errors
    }
  }, [activeTool]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.currency, JSON.stringify(currency));
    } catch {
      // Ignore storage quota errors
    }
  }, [currency]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.favorites, JSON.stringify(favorites));
    } catch {
      // Ignore storage quota errors
    }
  }, [favorites]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.recent, JSON.stringify(recentTools));
    } catch {
      // Ignore storage quota errors
    }
  }, [recentTools]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.sidebarCollapsed, JSON.stringify(sidebarCollapsed));
    } catch {
      // Ignore storage quota errors
    }
  }, [sidebarCollapsed]);

  const handleSelectTool = useCallback((id: ToolId) => {
    setActiveTool(id);
    setRecentTools((prev) => [id, ...prev.filter((item) => item !== id)].slice(0, 6));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleToggleFavorite = useCallback((id: ToolId) => {
    setFavorites((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [id, ...prev]
    );
  }, []);

  const isFavorite = favorites.includes(activeTool);

  const renderActiveTool = () => {
    const commonProps = {
      currency,
      isFavorite,
      onToggleFavorite: () => handleToggleFavorite(activeTool),
    };

    switch (activeTool) {
      case 'loan-amortization':
        return <LoanAmortization {...commonProps} />;
      case 'compound-interest':
        return <CompoundInterest {...commonProps} />;
      case 'npv-irr-payback':
        return <NpvIrrPayback {...commonProps} />;
      case 'break-even':
        return <BreakEvenAnalyzer {...commonProps} />;
      case 'margin-markup':
        return <MarginMarkupDiscount {...commonProps} />;
      case 'eoq-inventory':
        return <EoqInventory {...commonProps} />;
      case 'financial-ratios':
        return <FinancialRatios {...commonProps} />;
      case 'working-capital-ccc':
        return <WorkingCapitalCcc {...commonProps} />;
      case 'wacc':
        return <WaccCalculator {...commonProps} />;
      case 'depreciation':
        return <DepreciationCalculator {...commonProps} />;
      case 'bond-valuation':
        return <BondValuation {...commonProps} />;
      case 'demand-elasticity':
        return <DemandElasticity {...commonProps} />;
      case 'formula-sheet':
        return (
          <FormulaCheatSheet
            isFavorite={isFavorite}
            onToggleFavorite={() => handleToggleFavorite('formula-sheet')}
            onSelectTool={handleSelectTool}
          />
        );
      default:
        return <LoanAmortization {...commonProps} />;
    }
  };

  return (
    <div className="min-h-screen flex bg-[#0B0D10] text-[#F8FAFC]">
      <Sidebar
        activeTool={activeTool}
        onSelectTool={handleSelectTool}
        favorites={favorites}
        recentTools={recentTools}
        collapsed={sidebarCollapsed}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <Header
          activeTool={activeTool}
          onSelectTool={handleSelectTool}
          currency={currency}
          onChangeCurrency={setCurrency}
          onOpenFormulaModal={() => setFormulaModalOpen(true)}
          sidebarCollapsed={sidebarCollapsed}
          onToggleSidebarCollapse={() => setSidebarCollapsed((c) => !c)}
          onOpenMobileSidebar={() => setMobileOpen(true)}
        />

        <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
          {renderActiveTool()}

          <footer className="mt-10 pt-5 border-t border-[#2A3140] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-[#64748B] no-print">
            <span>FinDesk Pro · Client-side Business & Finance Toolkit</span>
            <span>All calculations & favorites stored locally in your browser.</span>
          </footer>
        </main>
      </div>

      <FormulaModal
        open={formulaModalOpen}
        onClose={() => setFormulaModalOpen(false)}
        onOpenTool={handleSelectTool}
      />
    </div>
  );
}
