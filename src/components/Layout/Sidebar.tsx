import React from 'react';
import {
  Landmark,
  TrendingUp,
  BarChart3,
  Crosshair,
  Percent,
  Package,
  ClipboardList,
  RefreshCw,
  PieChart,
  TrendingDown,
  ScrollText,
  Activity,
  BookOpen,
  Star,
  Clock,
  X,
  Calculator,
  GitCompareArrows,
} from 'lucide-react';
import { TOOL_CATEGORIES, TOOLS, TOOL_BY_ID, type ToolId } from '../../data/tools';

const TOOL_ICONS: Record<ToolId, React.ComponentType<{ className?: string }>> = {
  'loan-amortization': Landmark,
  'compound-interest': TrendingUp,
  'npv-irr-payback': BarChart3,
  'break-even': Crosshair,
  'margin-markup': Percent,
  'eoq-inventory': Package,
  'financial-ratios': ClipboardList,
  'working-capital-ccc': RefreshCw,
  wacc: PieChart,
  depreciation: TrendingDown,
  'bond-valuation': ScrollText,
  'demand-elasticity': Activity,
  'formula-sheet': BookOpen,
};

interface SidebarProps {
  activeTool: ToolId;
  onSelectTool: (id: ToolId) => void;
  favorites: ToolId[];
  recentTools: ToolId[];
  collapsed: boolean;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  scenariosActive: boolean;
  scenarioCount: number;
  onOpenScenarios: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTool,
  onSelectTool,
  favorites,
  recentTools,
  collapsed,
  mobileOpen,
  onCloseMobile,
  scenariosActive,
  scenarioCount,
  onOpenScenarios,
}) => {
  const handleSelect = (id: ToolId) => {
    onSelectTool(id);
    onCloseMobile();
  };

  const renderContent = (isCompact: boolean) => (
    <div className="flex flex-col h-full">
      {/* Brand header */}
      <div className="h-16 px-4 flex items-center justify-between border-b border-[#2A3140] shrink-0">
        <button
          type="button"
          onClick={() => handleSelect('loan-amortization')}
          className="flex items-center gap-2.5 text-left min-w-0 cursor-pointer"
          aria-label="FinDesk Pro home"
        >
          <div className="w-8 h-8 rounded-lg bg-[#10B981]/15 border border-[#10B981]/35 flex items-center justify-center shrink-0">
            <Calculator className="w-4 h-4 text-[#10B981]" />
          </div>
          {!isCompact && (
            <span className="font-display font-bold text-base tracking-tight text-[#F8FAFC] whitespace-nowrap truncate">
              FinDesk Pro
            </span>
          )}
        </button>

        {mobileOpen && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="lg:hidden p-1.5 rounded-lg text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#1C212B] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Scrollable Navigation */}
      <nav
        aria-label="Financial toolkit modules"
        className="flex-1 overflow-y-auto px-3 py-4 space-y-6"
      >
        {/* Saved Scenarios & Comparison */}
        <div>
          <button
            type="button"
            title={isCompact ? 'Saved Scenarios & Comparison' : undefined}
            aria-label="Saved Scenarios & Comparison"
            aria-current={scenariosActive ? 'page' : undefined}
            onClick={() => {
              onOpenScenarios();
              onCloseMobile();
            }}
            className={`w-full flex items-center ${
              isCompact ? 'justify-center px-2 py-2.5' : 'justify-between gap-2 px-2.5 py-2'
            } rounded-lg text-xs font-medium transition-colors text-left cursor-pointer ${
              scenariosActive
                ? 'bg-[#6366F1]/18 text-[#C7D2FE] border border-[#6366F1]/40'
                : 'text-[#CBD5E1] hover:bg-[#1C212B] hover:text-[#F8FAFC] border border-[#2A3140]/80'
            }`}
          >
            <span className="flex items-center gap-2.5 min-w-0">
              <GitCompareArrows
                className={`w-4 h-4 shrink-0 ${
                  scenariosActive ? 'text-[#818CF8]' : 'text-[#10B981]'
                }`}
              />
              {!isCompact && (
                <span className="truncate">Saved Scenarios</span>
              )}
            </span>
            {!isCompact && (
              <span className="font-mono tabular-nums text-[11px] text-[#94A3B8] shrink-0">
                {scenarioCount}
              </span>
            )}
          </button>
        </div>

        {/* Favorites */}
        {!isCompact && favorites.length > 0 && (
          <div>
            <div className="px-2.5 mb-2 flex items-center gap-1.5 text-[11px] font-semibold tracking-wide text-[#94A3B8]">
              <Star className="w-3 h-3 text-[#10B981]" />
              <span>Favorites</span>
            </div>
            <ul className="space-y-0.5">
              {favorites
                .filter((id) => TOOL_BY_ID[id])
                .map((id) => {
                  const tool = TOOL_BY_ID[id];
                  const Icon = TOOL_ICONS[id];
                  const active = activeTool === id;
                  return (
                    <li key={`fav-${id}`}>
                      <button
                        type="button"
                        onClick={() => handleSelect(id)}
                        className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium transition-colors text-left cursor-pointer ${
                          active
                            ? 'bg-[#1C212B] text-[#10B981]'
                            : 'text-[#CBD5E1] hover:bg-[#1C212B]/60 hover:text-[#F8FAFC]'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5 shrink-0 opacity-85" />
                        <span className="truncate">{tool.shortName}</span>
                      </button>
                    </li>
                  );
                })}
            </ul>
          </div>
        )}

        {/* Category Groups A–E */}
        {TOOL_CATEGORIES.map((category) => {
          const tools = TOOLS.filter((t) => t.category === category.id);
          return (
            <div key={category.id}>
              {!isCompact ? (
                <div className="px-2.5 mb-1.5 text-[11px] font-semibold text-[#94A3B8] truncate">
                  {category.id}. {category.shortTitle}
                </div>
              ) : (
                <div className="text-center mb-1.5 text-[10px] font-semibold text-[#64748B]">
                  {category.id}
                </div>
              )}
              <ul className="space-y-0.5">
                {tools.map((tool) => {
                  const Icon = TOOL_ICONS[tool.id];
                  const active = !scenariosActive && activeTool === tool.id;
                  return (
                    <li key={tool.id}>
                      <button
                        type="button"
                        title={isCompact ? tool.name : undefined}
                        aria-label={tool.name}
                        aria-current={active ? 'page' : undefined}
                        onClick={() => handleSelect(tool.id)}
                        className={`w-full flex items-center ${
                          isCompact ? 'justify-center px-2 py-2.5' : 'gap-2.5 px-2.5 py-2'
                        } rounded-lg text-xs font-medium transition-colors text-left cursor-pointer ${
                          active
                            ? 'bg-[#10B981]/14 text-[#10B981] border border-[#10B981]/25'
                            : 'text-[#CBD5E1] hover:bg-[#1C212B] hover:text-[#F8FAFC] border border-transparent'
                        }`}
                      >
                        <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#10B981]' : 'text-[#94A3B8]'}`} />
                        {!isCompact && (
                          <span className="truncate flex-1">{tool.shortName}</span>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}

        {/* Recent History */}
        {!isCompact && recentTools.length > 1 && (
          <div className="pt-2 border-t border-[#2A3140]">
            <div className="px-2.5 mb-2 flex items-center gap-1.5 text-[11px] font-semibold text-[#94A3B8]">
              <Clock className="w-3 h-3" />
              <span>Recent</span>
            </div>
            <ul className="space-y-0.5">
              {recentTools
                .filter((id) => id !== activeTool && TOOL_BY_ID[id])
                .slice(0, 4)
                .map((id) => {
                  const tool = TOOL_BY_ID[id];
                  return (
                    <li key={`rec-${id}`}>
                      <button
                        type="button"
                        onClick={() => handleSelect(id)}
                        className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs text-[#94A3B8] hover:bg-[#1C212B]/60 hover:text-[#F8FAFC] transition-colors text-left cursor-pointer"
                      >
                        <span className="truncate">{tool.shortName}</span>
                      </button>
                    </li>
                  );
                })}
            </ul>
          </div>
        )}
      </nav>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex flex-col shrink-0 bg-[#14171D] border-r border-[#2A3140] transition-[width] duration-200 h-screen sticky top-0 no-print ${
          collapsed ? 'w-[68px]' : 'w-[260px]'
        }`}
      >
        {renderContent(collapsed)}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden no-print">
          <div
            className="absolute inset-0 bg-black/70 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="absolute inset-y-0 left-0 w-[280px] max-w-[85vw] bg-[#14171D] border-r border-[#2A3140] shadow-2xl">
            {renderContent(false)}
          </aside>
        </div>
      )}
    </>
  );
};
