import type { ToolId } from '../data/tools';

export type CalculatorToolId = Exclude<ToolId, 'formula-sheet'>;

export type ScenarioInputValue = string | number | boolean | string[];
export type ScenarioInputMap = Record<string, ScenarioInputValue>;

export interface SavedScenario {
  id: string;
  name: string;
  toolId: CalculatorToolId;
  inputs: ScenarioInputMap;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ScenarioMetricRow {
  key: string;
  label: string;
  value: string;
  rawValue?: number | null;
  unit?: 'currency' | 'percent' | 'number' | 'days' | 'years' | 'units' | 'ratio' | 'text';
  higherIsBetter?: boolean;
}

export interface ScenarioSnapshot {
  valid: boolean;
  error?: string;
  headlineLabel: string;
  headlineValue: string;
  headlineRaw?: number | null;
  assumptions: ScenarioMetricRow[];
  outputs: ScenarioMetricRow[];
}
