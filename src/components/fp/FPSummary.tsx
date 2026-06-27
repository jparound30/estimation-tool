import { useState } from 'react';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';
import type { FPProject, FPType, FPComplexity, DevPattern, StatType } from '../../types';
import { calcFP } from '../../utils/fpCalculator';
import { getPhaseBreakdown } from '../../utils/ipaData';

const FP_TYPES: FPType[] = ['EI', 'EO', 'EQ', 'ILF', 'EIF'];
const COMPLEXITIES: FPComplexity[] = ['Low', 'Medium', 'High'];
const TYPE_LABELS: Record<FPType, string> = {
  EI: '外部入力', EO: '外部出力', EQ: '外部照会', ILF: '内部論理ファイル', EIF: '外部インタフェース',
};
const COLORS = ['#8b5cf6', '#3b82f6', '#06b6d4', '#10b981', '#f59e0b'];

const DEV_PATTERNS: DevPattern[] = ['新規開発', '改良開発', '再開発'];
const STAT_TYPES: StatType[] = ['P25', '中央', 'P75', '平均'];

type Tab = 'fp' | 'phase';

type Props = { project: FPProject; onUpdateProject: (patch: Partial<FPProject>) => void };

export default function FPSummary({ project, onUpdateProject }: Props) {
  const [tab, setTab] = useState<Tab>('fp');

  const weights = project.fpWeights;
  const totalFP = project.items.reduce((s, i) => s + calcFP(i.type, i.complexity, weights), 0);
  const totalHours = totalFP * project.productivityFactor;
  const totalCost = totalHours * project.hourlyRate;
  const totalDays = totalHours / 8;

  const byType = FP_TYPES.map((t) => {
    const items = project.items.filter((i) => i.type === t);
    const fp = items.reduce((s, i) => s + calcFP(i.type, i.complexity, weights), 0);
    return { name: t, label: TYPE_LABELS[t], fp, count: items.length };
  }).filter((r) => r.fp > 0);

  // 工程別工数配分
  const { rows: phaseRows, rawTotal } = getPhaseBreakdown(totalHours, project.devPattern, project.statType);

  // 工程別費用
  const phaseCostRows = phaseRows.map((row) => ({
    ...row,
    unitRate: project.phaseRates[row.phase] ?? 0,
    cost: row.hours * (project.phaseRates[row.phase] ?? 0),
  }));
  const phaseSubtotalHours = phaseRows.reduce((s, r) => s + r.hours, 0);
  const phaseSubtotalCost = phaseCostRows.reduce((s, r) => s + r.cost, 0);

  // 管理工数
  const mgmtHours = Math.round(totalHours * (project.managementRatio / 100) * 10) / 10;
  const mgmtDays = Math.round(mgmtHours / 8 * 10) / 10;
  const mgmtCost = mgmtHours * (project.managementHourlyRate ?? 0);

  const grandTotalHours = Math.round((phaseSubtotalHours + mgmtHours) * 10) / 10;
  const grandTotalDays = Math.round(grandTotalHours / 8 * 10) / 10;
  const grandTotalCost = phaseSubtotalCost + mgmtCost;

  const hasCost = phaseCostRows.some((r) => r.unitRate > 0) || (project.managementHourlyRate ?? 0) > 0;

  return (
    <div className="space-y-3">
      {/* 常時表示: 合計サマリー */}
      <div className="bg-white border border-gray-200 rounded-xl p-4">
        <h3 className="text-sm font-semibold text-gray-700 mb-3">合計サマリー</h3>
        <div className="space-y-2">
          <div className="flex justify-between items-center">
            <span className="text-sm text-gray-500">合計FP</span>
            <span className="font-bold text-purple-600 text-lg">{totalFP} FP</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-sm text-gray-500">合計時間</span>
            <span className="font-bold text-gray-700">{totalHours.toLocaleString()} h</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-sm text-gray-500">合計人日</span>
            <span className="font-bold text-gray-700">{totalDays.toFixed(1)} 人日</span>
          </div>
          {totalCost > 0 && (
            <div className="flex justify-between items-center pt-2 border-t border-gray-100">
              <span className="text-sm text-gray-500">合計費用（概算）</span>
              <span className="font-bold text-green-600">¥{totalCost.toLocaleString()}</span>
            </div>
          )}
          {hasCost && grandTotalCost > 0 && (
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-500">工程別費用合計</span>
              <span className="font-bold text-blue-600">¥{grandTotalCost.toLocaleString()}</span>
            </div>
          )}
        </div>
        <div className="mt-3 pt-3 border-t border-gray-100 text-xs text-gray-400 space-y-0.5">
          <div>{project.productivityFactor} 時間/FP で換算 / ¥{project.hourlyRate.toLocaleString()} /時</div>
        </div>
      </div>

      {/* タブ切り替えパネル */}
      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
        <div className="flex border-b border-gray-200">
          <button
            onClick={() => setTab('fp')}
            className={`flex-1 py-2.5 text-xs font-medium transition-colors ${
              tab === 'fp'
                ? 'bg-white text-purple-600 border-b-2 border-purple-600'
                : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
            }`}
          >
            FP内訳
          </button>
          <button
            onClick={() => setTab('phase')}
            className={`flex-1 py-2.5 text-xs font-medium transition-colors ${
              tab === 'phase'
                ? 'bg-white text-purple-600 border-b-2 border-purple-600'
                : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
            }`}
          >
            工程別配分
          </button>
        </div>

        {tab === 'fp' && (
          <div className="p-4 space-y-4">
            {byType.length > 0 ? (
              <>
                <div>
                  <h4 className="text-xs font-semibold text-gray-600 mb-2">種別内訳</h4>
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="text-gray-500">
                        <th className="text-left pb-1">種別</th>
                        <th className="text-right pb-1">件数</th>
                        <th className="text-right pb-1">FP</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                      {byType.map((row, i) => (
                        <tr key={row.name}>
                          <td className="py-1.5 flex items-center gap-1">
                            <span className="w-2 h-2 rounded-full inline-block" style={{ background: COLORS[i] }} />
                            <span className="font-medium">{row.name}</span>
                            <span className="text-gray-400">{row.label}</span>
                          </td>
                          <td className="py-1.5 text-right text-gray-600">{row.count}</td>
                          <td className="py-1.5 text-right font-mono font-bold text-purple-700">{row.fp}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <ResponsiveContainer width="100%" height={140}>
                    <PieChart>
                      <Pie data={byType} dataKey="fp" nameKey="name" cx="50%" cy="50%" outerRadius={55} label={({ name, percent }) => `${name} ${((percent ?? 0) * 100).toFixed(0)}%`} labelLine={false}>
                        {byType.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                      </Pie>
                      <Tooltip formatter={(v, name) => [`${v} FP`, name]} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </>
            ) : (
              <p className="text-xs text-gray-400 text-center py-4">アイテムを追加すると内訳が表示されます</p>
            )}
            <div>
              <h4 className="text-xs font-semibold text-gray-600 mb-2">FP重み付けテーブル</h4>
              <table className="w-full text-xs">
                <thead>
                  <tr className="text-gray-500">
                    <th className="text-left pb-1">種別</th>
                    {COMPLEXITIES.map((c) => <th key={c} className="text-center pb-1">{c}</th>)}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {FP_TYPES.map((t) => (
                    <tr key={t}>
                      <td className="py-1 font-medium text-gray-700">{t}</td>
                      {COMPLEXITIES.map((c) => (
                        <td key={c} className="py-1 text-center font-mono text-gray-600">{weights[t][c]}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'phase' && (
          <div className="p-4">
            {/* パターン・統計量セレクタ */}
            <div className="mb-3">
              <p className="text-xs text-gray-500 mb-1.5">開発パターン</p>
              <div className="flex gap-1">
                {DEV_PATTERNS.map((p) => (
                  <button key={p} onClick={() => onUpdateProject({ devPattern: p })}
                    className={`flex-1 py-1 text-xs rounded-lg border transition-colors ${
                      project.devPattern === p ? 'bg-purple-600 text-white border-purple-600' : 'border-gray-300 text-gray-600 hover:border-purple-400'
                    }`}
                  >{p}</button>
                ))}
              </div>
            </div>
            <div className="mb-4">
              <p className="text-xs text-gray-500 mb-1.5">統計量</p>
              <div className="flex gap-1">
                {STAT_TYPES.map((s) => (
                  <button key={s} onClick={() => onUpdateProject({ statType: s })}
                    className={`flex-1 py-1 text-xs rounded-lg border transition-colors ${
                      project.statType === s ? 'bg-purple-600 text-white border-purple-600' : 'border-gray-300 text-gray-600 hover:border-purple-400'
                    }`}
                  >{s}</button>
                ))}
              </div>
            </div>

            {totalHours === 0 ? (
              <p className="text-xs text-gray-400 text-center py-4">FPアイテムを追加すると工程別工数が表示されます</p>
            ) : (
              <>
                <table className="w-full text-xs">
                  <thead>
                    <tr className="text-gray-500 border-b border-gray-100">
                      <th className="text-left pb-1.5 font-medium">工程</th>
                      <th className="text-right pb-1.5 font-medium">補正%</th>
                      <th className="text-right pb-1.5 font-medium">時間</th>
                      <th className="text-right pb-1.5 font-medium">人日</th>
                      {hasCost && <th className="text-right pb-1.5 font-medium">費用</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {phaseCostRows.map((row) => (
                      <tr key={row.phase}>
                        <td className="py-1.5 font-medium text-gray-700 text-xs">{row.phase}</td>
                        <td className="py-1.5 text-right font-mono text-purple-700">{(row.normalizedRatio * 100).toFixed(1)}%</td>
                        <td className="py-1.5 text-right font-mono text-gray-700">{row.hours}h</td>
                        <td className="py-1.5 text-right font-mono text-gray-700">{row.days}d</td>
                        {hasCost && (
                          <td className="py-1.5 text-right font-mono text-gray-700">
                            {row.unitRate > 0 ? `¥${row.cost.toLocaleString()}` : '—'}
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="border-t border-gray-200">
                      <td className="pt-1.5 font-semibold text-gray-700 text-xs">小計</td>
                      <td className="pt-1.5 text-right font-mono text-purple-700 font-semibold">100.0%</td>
                      <td className="pt-1.5 text-right font-mono font-semibold text-gray-800">{phaseSubtotalHours.toFixed(1)}h</td>
                      <td className="pt-1.5 text-right font-mono font-semibold text-gray-800">{(phaseSubtotalHours / 8).toFixed(1)}d</td>
                      {hasCost && (
                        <td className="pt-1.5 text-right font-mono font-semibold text-gray-800">
                          {phaseSubtotalCost > 0 ? `¥${phaseSubtotalCost.toLocaleString()}` : '—'}
                        </td>
                      )}
                    </tr>
                    <tr className="bg-amber-50">
                      <td className="py-1.5 font-medium text-amber-800 text-xs">管理工数 {project.managementRatio}%</td>
                      <td className="py-1.5 text-right font-mono text-amber-600">—</td>
                      <td className="py-1.5 text-right font-mono text-amber-700">{mgmtHours}h</td>
                      <td className="py-1.5 text-right font-mono text-amber-700">{mgmtDays}d</td>
                      {hasCost && (
                        <td className="py-1.5 text-right font-mono text-amber-700">
                          {(project.managementHourlyRate ?? 0) > 0 ? `¥${mgmtCost.toLocaleString()}` : '—'}
                        </td>
                      )}
                    </tr>
                    <tr className="border-t-2 border-gray-200 bg-gray-50">
                      <td className="pt-1.5 font-bold text-gray-900 text-xs">総合計</td>
                      <td className="pt-1.5 text-right font-mono text-gray-500">—</td>
                      <td className="pt-1.5 text-right font-mono font-bold text-gray-900">{grandTotalHours}h</td>
                      <td className="pt-1.5 text-right font-mono font-bold text-gray-900">{grandTotalDays}d</td>
                      {hasCost && (
                        <td className="pt-1.5 text-right font-mono font-bold text-blue-700">
                          {grandTotalCost > 0 ? `¥${grandTotalCost.toLocaleString()}` : '—'}
                        </td>
                      )}
                    </tr>
                  </tfoot>
                </table>
                <p className="text-xs text-gray-400 mt-2">
                  ※IPA比率合計 {(rawTotal * 100).toFixed(1)}% を 100% に補正
                </p>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
