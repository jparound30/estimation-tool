import type { DevPattern, StatType, PhaseName, PhaseRatios } from '../types';

export const PHASE_NAMES: PhaseName[] = ['基本設計', '詳細設計', '製作', '結合テスト', '総合テスト'];

// IPAソフトウェア開発分析データ集に基づく工程別工数比率
// 各工程の比率は独立した統計値のため、合計は1.0にならない（正規化が必要）
export const IPA_EFFORT_DATA: Record<DevPattern, Record<StatType, PhaseRatios>> = {
  '新規開発': {
    'P25' :  { '基本設計': 0.122, '詳細設計': 0.119, '製作': 0.237, '結合テスト': 0.149, '総合テスト': 0.068 },
    '中央':  { '基本設計': 0.165, '詳細設計': 0.157, '製作': 0.316, '結合テスト': 0.201, '総合テスト': 0.119 },
    'P75' :  { '基本設計': 0.227, '詳細設計': 0.206, '製作': 0.397, '結合テスト': 0.237, '総合テスト': 0.170 },
    '平均':  { '基本設計': 0.182, '詳細設計': 0.172, '製作': 0.316, '結合テスト': 0.199, '総合テスト': 0.130 },
  },
  '改良開発': {
    'P25' :  { '基本設計': 0.109, '詳細設計': 0.109, '製作': 0.212, '結合テスト': 0.147, '総合テスト': 0.080 },
    '中央':  { '基本設計': 0.153, '詳細設計': 0.152, '製作': 0.297, '結合テスト': 0.200, '総合テスト': 0.142 },
    'P75' :  { '基本設計': 0.211, '詳細設計': 0.200, '製作': 0.387, '結合テスト': 0.262, '総合テスト': 0.216 },
    '平均':  { '基本設計': 0.164, '詳細設計': 0.161, '製作': 0.304, '結合テスト': 0.209, '総合テスト': 0.163 },
  },
  '再開発': {
    'P25' :  { '基本設計': 0.078, '詳細設計': 0.096, '製作': 0.257, '結合テスト': 0.152, '総合テスト': 0.090 },
    '中央':  { '基本設計': 0.143, '詳細設計': 0.152, '製作': 0.314, '結合テスト': 0.209, '総合テスト': 0.136 },
    'P75' :  { '基本設計': 0.202, '詳細設計': 0.200, '製作': 0.396, '結合テスト': 0.246, '総合テスト': 0.209 },
    '平均':  { '基本設計': 0.140, '詳細設計': 0.164, '製作': 0.326, '結合テスト': 0.207, '総合テスト': 0.163 },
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
