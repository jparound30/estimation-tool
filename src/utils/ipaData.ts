import type { DevPattern, StatType, PhaseName, PhaseRatios } from '../types';

export const PHASE_NAMES: PhaseName[] = ['基本設計', '詳細設計', '製作', '結合テスト', '総合テスト'];

// IPAソフトウェア開発分析データ集に基づく工程別工数比率
// 各工程の比率は独立した統計値のため、合計は1.0にならない（正規化が必要）
export const IPA_EFFORT_DATA: Record<DevPattern, Record<StatType, PhaseRatios>> = {
  '新規開発': {
    'P25':  { '基本設計': 0.12, '詳細設計': 0.14, '製作': 0.22, '結合テスト': 0.10, '総合テスト': 0.11 },
    '中央':  { '基本設計': 0.19, '詳細設計': 0.21, '製作': 0.31, '結合テスト': 0.16, '総合テスト': 0.17 },
    'P75':  { '基本設計': 0.27, '詳細設計': 0.29, '製作': 0.43, '結合テスト': 0.25, '総合テスト': 0.26 },
    '平均':  { '基本設計': 0.20, '詳細設計': 0.22, '製作': 0.32, '結合テスト': 0.17, '総合テスト': 0.18 },
  },
  '改良開発': {
    'P25':  { '基本設計': 0.10, '詳細設計': 0.12, '製作': 0.19, '結合テスト': 0.09, '総合テスト': 0.10 },
    '中央':  { '基本設計': 0.17, '詳細設計': 0.19, '製作': 0.29, '結合テスト': 0.14, '総合テスト': 0.15 },
    'P75':  { '基本設計': 0.25, '詳細設計': 0.27, '製作': 0.41, '結合テスト': 0.22, '総合テスト': 0.24 },
    '平均':  { '基本設計': 0.18, '詳細設計': 0.20, '製作': 0.30, '結合テスト': 0.15, '総合テスト': 0.16 },
  },
  '再開発': {
    'P25':  { '基本設計': 0.09, '詳細設計': 0.12, '製作': 0.20, '結合テスト': 0.09, '総合テスト': 0.10 },
    '中央':  { '基本設計': 0.15, '詳細設計': 0.19, '製作': 0.29, '結合テスト': 0.14, '総合テスト': 0.14 },
    'P75':  { '基本設計': 0.23, '詳細設計': 0.27, '製作': 0.42, '結合テスト': 0.21, '総合テスト': 0.22 },
    '平均':  { '基本設計': 0.17, '詳細設計': 0.21, '製作': 0.30, '結合テスト': 0.15, '総合テスト': 0.15 },
  },
};

export function normalizeRatios(ratios: PhaseRatios): PhaseRatios {
  const total = PHASE_NAMES.reduce((s, p) => s + ratios[p], 0);
  return Object.fromEntries(
    PHASE_NAMES.map((p) => [p, ratios[p] / total])
  ) as PhaseRatios;
}

export type PhaseBreakdownRow = {
  phase: PhaseName;
  rawRatio: number;
  normalizedRatio: number;
  hours: number;
  days: number;
};

export function getPhaseBreakdown(
  totalHours: number,
  pattern: DevPattern,
  stat: StatType
): { rows: PhaseBreakdownRow[]; rawTotal: number } {
  const raw = IPA_EFFORT_DATA[pattern][stat];
  const rawTotal = PHASE_NAMES.reduce((s, p) => s + raw[p], 0);
  const normalized = normalizeRatios(raw);

  const rows: PhaseBreakdownRow[] = PHASE_NAMES.map((phase) => ({
    phase,
    rawRatio: raw[phase],
    normalizedRatio: normalized[phase],
    hours: Math.round(totalHours * normalized[phase] * 10) / 10,
    days: Math.round((totalHours * normalized[phase]) / 8 * 10) / 10,
  }));

  return { rows, rawTotal };
}
