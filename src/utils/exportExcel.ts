import * as XLSX from 'xlsx';
import type { WorkloadProject, FPProject } from '../types';
import { calcFP } from './fpCalculator';
import { getPhaseBreakdown } from './ipaData';

export function exportWorkloadExcel(project: WorkloadProject) {
  const wb = XLSX.utils.book_new();

  // Summary sheet
  const roleMap: Record<string, { hours: number; cost: number }> = {};
  for (const f of project.features) {
    for (const t of f.tasks) {
      if (!roleMap[t.role]) roleMap[t.role] = { hours: 0, cost: 0 };
      roleMap[t.role].hours += t.hours;
      roleMap[t.role].cost += t.hours * (project.hourlyRates[t.role] ?? 0);
    }
  }
  const totalHours = Object.values(roleMap).reduce((s, r) => s + r.hours, 0);
  const totalCost = Object.values(roleMap).reduce((s, r) => s + r.cost, 0);

  const summaryData = [
    ['プロジェクト名', project.name],
    ['説明', project.description],
    ['作成日', project.createdAt.slice(0, 10)],
    [],
    ['役割', '合計時間', '合計人日', '単価(円/時)', '合計費用(円)'],
    ...Object.entries(roleMap).map(([role, { hours, cost }]) => [
      role, hours, Math.round(hours / 8 * 10) / 10, project.hourlyRates[role] ?? 0, cost,
    ]),
    [],
    ['合計', totalHours, Math.round(totalHours / 8 * 10) / 10, '', totalCost],
  ];
  const ws1 = XLSX.utils.aoa_to_sheet(summaryData);
  XLSX.utils.book_append_sheet(wb, ws1, 'サマリー');

  // Detail sheet
  const detailData = [
    ['機能/フェーズ', 'タスク名', '役割', '時間', '人日', '費用(円)', '備考'],
    ...project.features.flatMap((f) =>
      f.tasks.map((t) => [
        f.name, t.name, t.role, t.hours,
        Math.round(t.hours / 8 * 10) / 10,
        t.hours * (project.hourlyRates[t.role] ?? 0),
        t.note,
      ])
    ),
  ];
  const ws2 = XLSX.utils.aoa_to_sheet(detailData);
  XLSX.utils.book_append_sheet(wb, ws2, '詳細');

  XLSX.writeFile(wb, `${project.name}-工数見積もり.xlsx`);
}

export function exportWorkloadCsv(project: WorkloadProject) {
  const rows = [
    ['機能/フェーズ', 'タスク名', '役割', '時間', '人日', '費用(円)', '備考'],
    ...project.features.flatMap((f) =>
      f.tasks.map((t) => [
        f.name, t.name, t.role, t.hours,
        Math.round(t.hours / 8 * 10) / 10,
        t.hours * (project.hourlyRates[t.role] ?? 0),
        t.note,
      ])
    ),
  ];
  const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
  const bom = '﻿';
  const blob = new Blob([bom + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${project.name}-工数見積もり.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportFPExcel(project: FPProject) {
  const wb = XLSX.utils.book_new();
  const w = project.fpWeights;

  const totalFP = project.items.reduce((s, i) => s + calcFP(i.type, i.complexity, w), 0);
  const totalHours = totalFP * project.productivityFactor;
  const totalCost = totalHours * project.hourlyRate;

  const summaryData = [
    ['プロジェクト名', project.name],
    ['説明', project.description],
    ['作成日', project.createdAt.slice(0, 10)],
    [],
    ['合計FP', totalFP],
    ['FP→時間係数', project.productivityFactor],
    ['合計時間', totalHours],
    ['時間単価(円)', project.hourlyRate],
    ['合計費用(円)', totalCost],
  ];
  const ws1 = XLSX.utils.aoa_to_sheet(summaryData);
  XLSX.utils.book_append_sheet(wb, ws1, 'サマリー');

  const detailData = [
    ['名前', '種別', '複雑度', 'FP', '時間', '費用(円)', '備考'],
    ...project.items.map((i) => {
      const fp = calcFP(i.type, i.complexity, w);
      return [i.name, i.type, i.complexity, fp, fp * project.productivityFactor, fp * project.productivityFactor * project.hourlyRate, i.note];
    }),
  ];
  const ws2 = XLSX.utils.aoa_to_sheet(detailData);
  XLSX.utils.book_append_sheet(wb, ws2, '詳細');

  const FP_TYPES = ['EI', 'EO', 'EQ', 'ILF', 'EIF'] as const;
  const weightsData = [
    ['種別', 'Low', 'Medium', 'High'],
    ...FP_TYPES.map((t) => [t, w[t].Low, w[t].Medium, w[t].High]),
  ];
  const ws3 = XLSX.utils.aoa_to_sheet(weightsData);
  XLSX.utils.book_append_sheet(wb, ws3, 'FP重み付け');

  const { rows: phaseRows, rawTotal } = getPhaseBreakdown(totalHours, project.devPattern, project.statType);
  const mgmtHours = Math.round(totalHours * (project.managementRatio / 100) * 10) / 10;
  const mgmtCost = mgmtHours * (project.managementHourlyRate ?? 0);
  const phaseCostRows = phaseRows.map((r) => ({
    ...r,
    unitRate: project.phaseRates[r.phase] ?? 0,
    cost: r.hours * (project.phaseRates[r.phase] ?? 0),
  }));
  const phaseSubtotalCost = phaseCostRows.reduce((s, r) => s + r.cost, 0);
  const grandTotalHours = Math.round((totalHours + mgmtHours) * 10) / 10;
  const grandTotalCost = phaseSubtotalCost + mgmtCost;

  const phaseData = [
    [`開発パターン: ${project.devPattern}　統計量: ${project.statType}　（比率合計: ${(rawTotal * 100).toFixed(0)}% → 1.0に補正）`],
    [],
    ['工程', '比率(原値)', '補正比率', '時間', '人日', '単価(円/時)', '費用(円)'],
    ...phaseCostRows.map((r) => [
      r.phase,
      r.rawRatio,
      Math.round(r.normalizedRatio * 1000) / 1000,
      r.hours,
      r.days,
      r.unitRate,
      r.cost,
    ]),
    ['小計', rawTotal, 1.000, totalHours, Math.round(totalHours / 8 * 10) / 10, '', phaseSubtotalCost],
    [`管理工数 ${project.managementRatio}%`, '', '', mgmtHours, Math.round(mgmtHours / 8 * 10) / 10, project.managementHourlyRate ?? 0, mgmtCost],
    [],
    ['総合計', '', '', grandTotalHours, Math.round(grandTotalHours / 8 * 10) / 10, '', grandTotalCost],
  ];
  const ws4 = XLSX.utils.aoa_to_sheet(phaseData);
  XLSX.utils.book_append_sheet(wb, ws4, '工程別工数');

  XLSX.writeFile(wb, `${project.name}-FP見積もり.xlsx`);
}

export function exportFPCsv(project: FPProject) {
  const w = project.fpWeights;
  const rows = [
    ['名前', '種別', '複雑度', 'FP', '時間', '費用(円)', '備考'],
    ...project.items.map((i) => {
      const fp = calcFP(i.type, i.complexity, w);
      return [i.name, i.type, i.complexity, fp, fp * project.productivityFactor, fp * project.productivityFactor * project.hourlyRate, i.note];
    }),
  ];
  const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
  const bom = '﻿';
  const blob = new Blob([bom + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${project.name}-FP見積もり.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
