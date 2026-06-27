import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';
import type { FPProject, FPType, FPComplexity } from '../../types';
import { calcFP } from '../../utils/fpCalculator';
import PhaseBreakdown from './PhaseBreakdown';

const FP_TYPES: FPType[] = ['EI', 'EO', 'EQ', 'ILF', 'EIF'];
const COMPLEXITIES: FPComplexity[] = ['Low', 'Medium', 'High'];
const TYPE_LABELS: Record<FPType, string> = {
  EI: '外部入力', EO: '外部出力', EQ: '外部照会', ILF: '内部論理ファイル', EIF: '外部インタフェース',
};
const COLORS = ['#8b5cf6', '#3b82f6', '#06b6d4', '#10b981', '#f59e0b'];

type Props = { project: FPProject; onUpdateProject: (patch: Partial<FPProject>) => void };

export default function FPSummary({ project, onUpdateProject }: Props) {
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

  return (
    <div className="space-y-4">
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
        </div>
        <div className="mt-3 pt-3 border-t border-gray-100 text-xs text-gray-400 space-y-0.5">
          <div>{project.productivityFactor} 時間/FP で換算</div>
          <div>¥{project.hourlyRate.toLocaleString()} /時</div>
        </div>
      </div>

      {byType.length > 0 && (
        <div className="bg-white border border-gray-200 rounded-xl p-4">
          <h3 className="text-sm font-semibold text-gray-700 mb-3">種別内訳</h3>
          <table className="w-full text-xs mb-3">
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
                    <span className="text-gray-400 text-xs">{row.label}</span>
                  </td>
                  <td className="py-1.5 text-right text-gray-600">{row.count}</td>
                  <td className="py-1.5 text-right font-mono font-bold text-purple-700">{row.fp}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <ResponsiveContainer width="100%" height={160}>
            <PieChart>
              <Pie data={byType} dataKey="fp" nameKey="name" cx="50%" cy="50%" outerRadius={60} label={({ name, percent }) => `${name} ${((percent ?? 0) * 100).toFixed(0)}%`} labelLine={false}>
                {byType.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
              </Pie>
              <Tooltip formatter={(v, name) => [`${v} FP`, name]} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      )}

      <div className="bg-white border border-gray-200 rounded-xl p-4">
        <h3 className="text-sm font-semibold text-gray-700 mb-3">FP重み付けテーブル</h3>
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

      <PhaseBreakdown
        project={project}
        totalHours={totalHours}
        onUpdateProject={onUpdateProject}
      />
    </div>
  );
}
