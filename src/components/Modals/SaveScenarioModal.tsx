import React, { useEffect, useState } from 'react';
import { BookmarkPlus, X } from 'lucide-react';
import { TOOL_BY_ID } from '../../data/tools';
import type { CalculatorToolId } from '../../types/scenarios';

interface SaveScenarioModalProps {
  open: boolean;
  toolId: CalculatorToolId;
  previewSummary?: { label: string; value: string };
  onClose: () => void;
  onSave: (name: string, notes: string) => void;
}

export const SaveScenarioModal: React.FC<SaveScenarioModalProps> = ({
  open,
  toolId,
  previewSummary,
  onClose,
  onSave,
}) => {
  const [name, setName] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setName('');
      setNotes('');
      setError('');
    }
  }, [open, toolId]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const tool = TOOL_BY_ID[toolId];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Enter a name for this scenario.');
      return;
    }
    onSave(trimmed, notes.trim());
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Save scenario"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 no-print"
    >
      <div
        className="absolute inset-0 bg-black/75 backdrop-blur-xs"
        onClick={onClose}
        aria-hidden="true"
      />
      <form
        onSubmit={handleSubmit}
        className="relative z-10 w-full max-w-md rounded-2xl border border-[#2A3140] bg-[#14171D] shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-[#2A3140]">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-[#10B981]/14 border border-[#10B981]/30 flex items-center justify-center shrink-0">
              <BookmarkPlus className="w-4 h-4 text-[#10B981]" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-[#F8FAFC] truncate">
                Save Scenario
              </h2>
              <p className="text-xs text-[#94A3B8] truncate">{tool.shortName}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close save scenario dialog"
            className="p-1.5 rounded-lg text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#1C212B] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {previewSummary && (
            <div className="rounded-lg border border-[#2A3140] bg-[#0B0D10] px-3.5 py-2.5 flex items-baseline justify-between gap-3">
              <span className="text-xs text-[#94A3B8]">{previewSummary.label}</span>
              <span className="text-sm font-mono tabular-nums font-semibold text-[#10B981]">
                {previewSummary.value}
              </span>
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="scenario-name" className="text-xs font-medium text-[#CBD5E1] block">
              Scenario Name
            </label>
            <input
              id="scenario-name"
              type="text"
              autoFocus
              maxLength={60}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError('');
              }}
              placeholder="e.g., Base Case (6.5%), Optimistic Pricing"
              className="w-full rounded-lg border border-[#2A3140] bg-[#1C212B] px-3 py-2 text-sm text-[#F8FAFC] placeholder-[#64748B] focus:border-[#10B981] focus:outline-none focus:ring-1 focus:ring-[#10B981]/40"
            />
            {error && (
              <p role="alert" className="text-xs text-rose-400">
                {error}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="scenario-notes" className="text-xs font-medium text-[#CBD5E1] block">
              Notes <span className="text-[#64748B]">(Optional)</span>
            </label>
            <textarea
              id="scenario-notes"
              rows={2}
              maxLength={200}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Key assumption or reason for saving..."
              className="w-full rounded-lg border border-[#2A3140] bg-[#1C212B] px-3 py-2 text-sm text-[#F8FAFC] placeholder-[#64748B] focus:border-[#10B981] focus:outline-none focus:ring-1 focus:ring-[#10B981]/40 resize-none"
            />
          </div>
        </div>

        <div className="px-5 py-3.5 border-t border-[#2A3140] bg-[#0B0D10]/50 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 text-xs font-medium rounded-lg border border-[#2A3140] bg-[#14171D] text-[#CBD5E1] hover:bg-[#1C212B] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#10B981] text-[#0B0D10] hover:bg-[#059669] transition-colors cursor-pointer"
          >
            Save to Browser
          </button>
        </div>
      </form>
    </div>
  );
};
