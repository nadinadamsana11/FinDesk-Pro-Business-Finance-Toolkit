import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import { Header } from './components/Layout/Header';
import { Sidebar } from './components/Layout/Sidebar';
import { FormulaModal } from './components/Modals/FormulaModal';
import { SaveScenarioModal } from './components/Modals/SaveScenarioModal';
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
import { ScenariosComparison } from './components/Tools/ScenariosComparison';
import { WaccCalculator } from './components/Tools/WaccCalculator';
import { WorkingCapitalCcc } from './components/Tools/WorkingCapitalCcc';
import { TOOL_BY_ID, type ToolId } from './data/tools';
import type {
  CalculatorToolId,
  SavedScenario,
  ScenarioInputMap,
} from './types/scenarios';
import { CURRENCIES, type CurrencyCode } from './utils/formatters';
import {
  SCENARIOS_STORAGE_KEY,
  STARTER_SCENARIOS,
  evaluateScenarioSnapshot,
} from './utils/scenarioEngine';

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

function loadScenarios(): SavedScenario[] {
  try {
    const raw = window.localStorage.getItem(SCENARIOS_STORAGE_KEY);
    if (raw === null) return STARTER_SCENARIOS;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return STARTER_SCENARIOS;
    return parsed.filter(
      (item): item is SavedScenario =>
        item &&
        typeof item.id === 'string' &&
        typeof item.name === 'string' &&
        typeof item.toolId === 'string' &&
        item.toolId in TOOL_BY_ID &&
        item.toolId !== 'formula-sheet' &&
        item.inputs &&
        typeof item.inputs === 'object'
    );
  } catch {
    return STARTER_SCENARIOS;
  }
}

export default function App() {
  const [activeTool, setActiveTool] = useState<ToolId>(() => {
    const saved = loadJson<string>(STORAGE_KEYS.activeTool, 'loan-amortization');
    return saved in TOOL_BY_ID ? (saved as ToolId) : 'loan-amortization';
  });

  const [showScenariosView, setShowScenariosView] = useState(false);
  const [comparisonInitialTool, setComparisonInitialTool] =
    useState<CalculatorToolId | null>(null);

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

  const [scenarios, setScenarios] = useState<SavedScenario[]>(loadScenarios);
  const [loadedScenario, setLoadedScenario] = useState<{
    toolId: CalculatorToolId;
    inputs: ScenarioInputMap;
    nonce: number;
  } | null>(null);

  const [saveModalDraft, setSaveModalDraft] = useState<{
    toolId: CalculatorToolId;
    inputs: ScenarioInputMap;
  } | null>(null);

  const [toast, setToast] = useState<{
    message: string;
    toolId?: CalculatorToolId;
  } | null>(null);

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

  useEffect(() => {
    try {
      window.localStorage.setItem(SCENARIOS_STORAGE_KEY, JSON.stringify(scenarios));
    } catch {
      // Ignore storage quota errors
    }
  }, [scenarios]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const handleSelectTool = useCallback((id: ToolId) => {
    setShowScenariosView(false);
    setActiveTool(id);
    setRecentTools((prev) => [id, ...prev.filter((item) => item !== id)].slice(0, 6));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleOpenScenarios = useCallback((toolFilter?: CalculatorToolId | null) => {
    setComparisonInitialTool(toolFilter ?? null);
    setShowScenariosView(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleToggleFavorite = useCallback((id: ToolId) => {
    setFavorites((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [id, ...prev]
    );
  }, []);

  const openSaveScenarioModal = useCallback(
    (toolId: CalculatorToolId, inputs: ScenarioInputMap) => {
      setSaveModalDraft({ toolId, inputs });
    },
    []
  );

  const handleSaveScenarioConfirm = useCallback(
    (name: string, notes: string) => {
      if (!saveModalDraft) return;
      const now = new Date().toISOString();
      const newScenario: SavedScenario = {
        id: `sc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name,
        toolId: saveModalDraft.toolId,
        inputs: saveModalDraft.inputs,
        notes: notes || undefined,
        createdAt: now,
        updatedAt: now,
      };
      setScenarios((prev) => [newScenario, ...prev]);
      setToast({
        message: `Saved “${name}” to browser storage.`,
        toolId: saveModalDraft.toolId,
      });
    },
    [saveModalDraft]
  );

  const handleLoadScenario = useCallback((scenario: SavedScenario) => {
    setLoadedScenario({
      toolId: scenario.toolId,
      inputs: scenario.inputs,
      nonce: Date.now(),
    });
    setActiveTool(scenario.toolId);
    setShowScenariosView(false);
    setToast({ message: `Loaded “${scenario.name}” into ${TOOL_BY_ID[scenario.toolId].shortName}.` });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleRenameScenario = useCallback((id: string, name: string) => {
    const now = new Date().toISOString();
    setScenarios((prev) =>
      prev.map((s) => (s.id === id ? { ...s, name, updatedAt: now } : s))
    );
  }, []);

  const handleDuplicateScenario = useCallback((scenario: SavedScenario) => {
    const now = new Date().toISOString();
    const copy: SavedScenario = {
      ...scenario,
      id: `sc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: `${scenario.name} (Copy)`,
      createdAt: now,
      updatedAt: now,
    };
    setScenarios((prev) => [copy, ...prev]);
    setToast({ message: `Duplicated “${scenario.name}”.` });
  }, []);

  const handleDeleteScenario = useCallback((id: string) => {
    setScenarios((prev) => prev.filter((s) => s.id !== id));
  }, []);

  const isFavorite = favorites.includes(activeTool);

  const renderActiveTool = () => {
    if (showScenariosView) {
      return (
        <ScenariosComparison
          key={`scenarios-${comparisonInitialTool ?? 'all'}`}
          scenarios={scenarios}
          currency={currency}
          initialToolFilter={comparisonInitialTool}
          onLoadScenario={handleLoadScenario}
          onRenameScenario={handleRenameScenario}
          onDuplicateScenario={handleDuplicateScenario}
          onDeleteScenario={handleDeleteScenario}
          onOpenCalculator={(toolId) => handleSelectTool(toolId)}
        />
      );
    }

    const hydratedInputs =
      loadedScenario && loadedScenario.toolId === activeTool
        ? loadedScenario.inputs
        : undefined;
    const toolKey =
      loadedScenario && loadedScenario.toolId === activeTool
        ? `${activeTool}-${loadedScenario.nonce}`
        : activeTool;

    const getCommon = (toolId: CalculatorToolId) => ({
      currency,
      isFavorite,
      onToggleFavorite: () => handleToggleFavorite(toolId),
      initialInputs: hydratedInputs,
      onSaveScenario: (inputs: ScenarioInputMap) => openSaveScenarioModal(toolId, inputs),
    });

    switch (activeTool) {
      case 'loan-amortization':
        return <LoanAmortization key={toolKey} {...getCommon('loan-amortization')} />;
      case 'compound-interest':
        return <CompoundInterest key={toolKey} {...getCommon('compound-interest')} />;
      case 'npv-irr-payback':
        return <NpvIrrPayback key={toolKey} {...getCommon('npv-irr-payback')} />;
      case 'break-even':
        return <BreakEvenAnalyzer key={toolKey} {...getCommon('break-even')} />;
      case 'margin-markup':
        return <MarginMarkupDiscount key={toolKey} {...getCommon('margin-markup')} />;
      case 'eoq-inventory':
        return <EoqInventory key={toolKey} {...getCommon('eoq-inventory')} />;
      case 'financial-ratios':
        return <FinancialRatios key={toolKey} {...getCommon('financial-ratios')} />;
      case 'working-capital-ccc':
        return <WorkingCapitalCcc key={toolKey} {...getCommon('working-capital-ccc')} />;
      case 'wacc':
        return <WaccCalculator key={toolKey} {...getCommon('wacc')} />;
      case 'depreciation':
        return <DepreciationCalculator key={toolKey} {...getCommon('depreciation')} />;
      case 'bond-valuation':
        return <BondValuation key={toolKey} {...getCommon('bond-valuation')} />;
      case 'demand-elasticity':
        return <DemandElasticity key={toolKey} {...getCommon('demand-elasticity')} />;
      case 'formula-sheet':
        return (
          <FormulaCheatSheet
            isFavorite={isFavorite}
            onToggleFavorite={() => handleToggleFavorite('formula-sheet')}
            onSelectTool={handleSelectTool}
          />
        );
      default:
        return <LoanAmortization key={toolKey} {...getCommon('loan-amortization')} />;
    }
  };

  const draftPreview = saveModalDraft
    ? (() => {
        const snap = evaluateScenarioSnapshot(
          saveModalDraft.toolId,
          saveModalDraft.inputs,
          currency
        );
        return { label: snap.headlineLabel, value: snap.headlineValue };
      })()
    : undefined;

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
        scenariosActive={showScenariosView}
        scenarioCount={scenarios.length}
        onOpenScenarios={() => handleOpenScenarios(null)}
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
            <span>All calculations, scenarios & favorites stored locally in your browser.</span>
          </footer>
        </main>
      </div>

      <FormulaModal
        open={formulaModalOpen}
        onClose={() => setFormulaModalOpen(false)}
        onOpenTool={handleSelectTool}
      />

      <SaveScenarioModal
        open={Boolean(saveModalDraft)}
        toolId={saveModalDraft?.toolId ?? 'loan-amortization'}
        previewSummary={draftPreview}
        onClose={() => setSaveModalDraft(null)}
        onSave={handleSaveScenarioConfirm}
      />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 flex items-center gap-3 rounded-xl border border-[#10B981]/40 bg-[#14171D] px-4 py-3 shadow-2xl max-w-sm no-print"
        >
          <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-xs font-medium text-[#F8FAFC]">{toast.message}</p>
            {toast.toolId && (
              <button
                type="button"
                onClick={() => {
                  handleOpenScenarios(toast.toolId ?? null);
                  setToast(null);
                }}
                className="text-[11px] font-semibold text-[#10B981] hover:text-[#34D399] mt-0.5 cursor-pointer"
              >
                Compare side by side →
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss notification"
            className="p-1 text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
