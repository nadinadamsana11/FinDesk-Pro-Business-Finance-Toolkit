import React, { useState } from 'react';
import {
  BookmarkPlus,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Printer,
  RotateCcw,
  Star,
  AlertTriangle,
  CheckCircle2,
  MinusCircle,
} from 'lucide-react';
import type { StepItem, HealthStatus } from '../../utils/financeMath';
import type { ToolDefinition } from '../../data/tools';
import { CATEGORY_BY_ID } from '../../data/tools';

interface ToolHeaderProps {
  tool: ToolDefinition;
  isFavorite: boolean;
  onToggleFavorite: () => void;
  onReset: () => void;
  onCopyResults: () => void;
  onPrint: () => void;
  onSaveScenario?: () => void;
}

export const ToolHeader: React.FC<ToolHeaderProps> = ({
  tool,
  isFavorite,
  onToggleFavorite,
  onReset,
  onCopyResults,
  onPrint,
  onSaveScenario,
}) => {
  const [copied, setCopied] = useState(false);
  const category = CATEGORY_BY_ID[tool.category];

  const handleCopy = () => {
    onCopyResults();
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="flex flex-col gap-4 pb-6 border-b border-[#2A3140] lg:flex-row lg:items-end lg:justify-between print-surface">
      <div className="min-w-0">
        <div className="flex items-center gap-2 text-xs text-[#94A3B8] mb-1.5">
          <span>Category {category.id}</span>
          <span aria-hidden="true">·</span>
          <span>{category.title}</span>
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-[#F8FAFC] leading-tight">
          {tool.name}
        </h1>
        <p className="mt-1.5 text-sm text-[#94A3B8] max-w-2xl leading-relaxed">
          {tool.description}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2 shrink-0 no-print">
        {onSaveScenario && (
          <button
            type="button"
            onClick={onSaveScenario}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-[#6366F1]/45 bg-[#6366F1]/14 text-[#C7D2FE] hover:bg-[#6366F1]/25 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <BookmarkPlus className="w-3.5 h-3.5" />
            <span>Save Scenario</span>
          </button>
        )}

        <button
          type="button"
          onClick={onToggleFavorite}
          aria-label={isFavorite ? `Remove ${tool.shortName} from favorites` : `Add ${tool.shortName} to favorites`}
          className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            isFavorite
              ? 'bg-[#1C212B] border-[#10B981]/50 text-[#10B981]'
              : 'bg-[#14171D] border-[#2A3140] text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#1C212B]'
          }`}
        >
          <Star className={`w-3.5 h-3.5 ${isFavorite ? 'fill-[#10B981]' : ''}`} />
          <span>{isFavorite ? 'Saved' : 'Favorite'}</span>
        </button>

        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-[#2A3140] bg-[#14171D] text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#1C212B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset</span>
        </button>

        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-[#2A3140] bg-[#14171D] text-[#F8FAFC] hover:bg-[#1C212B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-[#10B981]" />
              <span className="text-[#10B981]">Copied</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5 text-[#94A3B8]" />
              <span>Copy Results</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={onPrint}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#10B981] text-[#0B0D10] hover:bg-[#059669] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Printer className="w-3.5 h-3.5" />
          <span>Export Report / Print PDF</span>
        </button>
      </div>
    </div>
  );
};

interface NumberFieldProps {
  id: string;
  label: string;
  value: number | string;
  onChange: (value: string) => void;
  prefix?: string;
  suffix?: string;
  min?: number;
  max?: number;
  step?: number;
  showSlider?: boolean;
  sliderMax?: number;
  sliderMin?: number;
  sliderStep?: number;
  hint?: string;
}

export const NumberField: React.FC<NumberFieldProps> = ({
  id,
  label,
  value,
  onChange,
  prefix,
  suffix,
  min,
  max,
  step = 1,
  showSlider = false,
  sliderMin = 0,
  sliderMax = 100,
  sliderStep,
  hint,
}) => {
  const numericVal = typeof value === 'number' ? value : parseFloat(value);
  const sliderVal = Number.isFinite(numericVal)
    ? Math.min(sliderMax, Math.max(sliderMin, numericVal))
    : sliderMin;

  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between gap-2">
        <label htmlFor={id} className="text-xs font-medium text-[#CBD5E1]">
          {label}
        </label>
        {hint && <span className="text-[11px] text-[#94A3B8]">{hint}</span>}
      </div>

      <div className="relative flex items-center">
        {prefix && (
          <span className="absolute left-3 text-xs font-mono text-[#94A3B8] pointer-events-none select-none">
            {prefix}
          </span>
        )}
        <input
          id={id}
          type="number"
          inputMode="decimal"
          value={value}
          min={min}
          max={max}
          step={step}
          onChange={(e) => onChange(e.target.value)}
          className={`w-full rounded-lg border border-[#2A3140] bg-[#1C212B] py-2 text-sm font-mono tabular-nums text-[#F8FAFC] placeholder-[#64748B] focus:border-[#10B981] focus:outline-none focus:ring-1 focus:ring-[#10B981]/40 transition-colors ${
            prefix ? (prefix.length > 2 ? 'pl-11' : 'pl-8') : 'pl-3'
          } ${suffix ? (suffix.length > 3 ? 'pr-14' : 'pr-9') : 'pr-3'}`}
        />
        {suffix && (
          <span className="absolute right-3 text-xs font-mono text-[#94A3B8] pointer-events-none select-none">
            {suffix}
          </span>
        )}
      </div>

      {showSlider && (
        <input
          type="range"
          aria-label={`${label} slider`}
          min={sliderMin}
          max={sliderMax}
          step={sliderStep ?? step}
          value={sliderVal}
          onChange={(e) => onChange(e.target.value)}
          className="no-print"
        />
      )}
    </div>
  );
};

interface KpiCardProps {
  label: string;
  value: string;
  subtext?: string;
  accent?: 'emerald' | 'indigo' | 'amber' | 'rose' | 'neutral';
  prominent?: boolean;
}

export const KpiCard: React.FC<KpiCardProps> = ({
  label,
  value,
  subtext,
  accent = 'neutral',
  prominent = false,
}) => {
  const accentColor =
    accent === 'emerald'
      ? 'text-[#10B981]'
      : accent === 'indigo'
      ? 'text-[#818CF8]'
      : accent === 'amber'
      ? 'text-amber-400'
      : accent === 'rose'
      ? 'text-rose-400'
      : 'text-[#F8FAFC]';

  return (
    <div className="rounded-xl border border-[#2A3140] bg-[#14171D] p-4 flex flex-col justify-between gap-1.5 print-surface">
      <div className="text-xs font-medium text-[#94A3B8]">{label}</div>
      <div
        className={`font-mono tabular-nums font-semibold tracking-tight whitespace-nowrap truncate ${
          prominent ? 'text-xl sm:text-2xl' : 'text-lg sm:text-xl'
        } ${accentColor}`}
        title={value}
      >
        {value}
      </div>
      {subtext && <div className="text-[11px] text-[#94A3B8] leading-snug">{subtext}</div>}
    </div>
  );
};

interface StatusBadgeProps {
  status: HealthStatus | 'Accept Project' | 'Reject Project' | 'Indifferent' | string;
  tone?: 'emerald' | 'amber' | 'rose' | 'indigo' | 'neutral';
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, tone }) => {
  const resolvedTone =
    tone ??
    (status === 'Strong' || status === 'Accept Project' || status === 'Trading at Premium'
      ? 'emerald'
      : status === 'Moderate' || status === 'Indifferent' || status === 'Trading at Par' || status === 'Unitary Elastic'
      ? 'amber'
      : status === 'Risky' || status === 'Reject Project'
      ? 'rose'
      : 'neutral');

  const classes =
    resolvedTone === 'emerald'
      ? 'bg-emerald-500/12 text-[#34D399] border-emerald-500/30'
      : resolvedTone === 'amber'
      ? 'bg-amber-500/12 text-amber-300 border-amber-500/30'
      : resolvedTone === 'rose'
      ? 'bg-rose-500/12 text-rose-300 border-rose-500/30'
      : resolvedTone === 'indigo'
      ? 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30'
      : 'bg-[#1C212B] text-[#94A3B8] border-[#2A3140]';

  const Icon =
    resolvedTone === 'emerald'
      ? CheckCircle2
      : resolvedTone === 'rose'
      ? AlertTriangle
      : MinusCircle;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-md border whitespace-nowrap ${classes}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" />
      <span>{status}</span>
    </span>
  );
};

interface StepBreakdownProps {
  title?: string;
  steps: StepItem[];
  defaultOpen?: boolean;
}

export const StepBreakdown: React.FC<StepBreakdownProps> = ({
  title = 'Step-by-Step Calculation Breakdown',
  steps,
  defaultOpen = false,
}) => {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <section className="rounded-xl border border-[#2A3140] bg-[#14171D] overflow-hidden print-surface">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className="w-full flex items-center justify-between gap-4 px-5 py-3.5 text-left hover:bg-[#1C212B]/60 transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="text-sm font-semibold text-[#F8FAFC]">{title}</span>
          <span className="text-xs text-[#94A3B8] hidden sm:inline">
            · {steps.length} steps
          </span>
        </div>
        <div className="flex items-center gap-1.5 text-xs text-[#94A3B8] shrink-0 no-print">
          <span>{open ? 'Hide' : 'Show work'}</span>
          {open ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </div>
      </button>

      {open && (
        <div className="border-t border-[#2A3140] divide-y divide-[#2A3140]">
          {steps.map((step, idx) => (
            <div key={step.label} className="px-5 py-4 space-y-1.5">
              <div className="flex items-baseline justify-between gap-4">
                <div className="text-xs font-semibold text-[#F8FAFC]">
                  {idx + 1}. {step.label}
                </div>
                <div className="text-sm font-mono tabular-nums font-semibold text-[#10B981] shrink-0">
                  {step.result}
                </div>
              </div>
              <div className="text-xs font-mono text-[#818CF8] break-words">
                {step.formula}
              </div>
              <div className="text-xs font-mono tabular-nums text-[#94A3B8] break-words">
                {step.calculation}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
};

interface ValidationNoticeProps {
  message: string;
}

export const ValidationNotice: React.FC<ValidationNoticeProps> = ({ message }) => (
  <div
    role="alert"
    className="flex items-start gap-2.5 rounded-xl border border-rose-500/35 bg-rose-500/10 px-4 py-3 text-sm text-rose-200"
  >
    <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
    <span>{message}</span>
  </div>
);

export const CHART_COLORS = {
  emerald: '#10B981',
  emeraldLight: '#34D399',
  indigo: '#6366F1',
  indigoLight: '#818CF8',
  amber: '#F59E0B',
  rose: '#F43F5E',
  slate: '#64748B',
  grid: '#232936',
  axis: '#94A3B8',
};

export const CHART_TOOLTIP_STYLE: React.CSSProperties = {
  backgroundColor: '#14171D',
  border: '1px solid #2A3140',
  borderRadius: '8px',
  color: '#F8FAFC',
  fontSize: '12px',
  fontFamily: 'JetBrains Mono, monospace',
};
