import type { DevPattern, StatType, FPProject } from '../../types';
import { getPhaseBreakdown } from '../../utils/ipaData';

type Props = {
  project: FPProject;
  totalHours: number;
  onUpdateProject: (patch: Partial<FPProject>) => void;
};

const DEV_PATTERNS: DevPattern[] = ['新規開発', '改良開発', '再開発'];
const STAT_TYPES: StatType[] = ['P25', '中央', 'P75', '平均'];

export default function PhaseBreakdown({ project, totalHours, onUpdateProject }: Props) {
  const { rows, rawTotal } = getPhaseBreakdown(totalHours, project.devPattern, project.statType);

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-4">
      <h3 className="text-sm font-semibold text-gray-700 mb-3">工程別工数配分（IPA統計）</h3>

      <div className="mb-3">
        <p className="text-xs text-gray-500 mb-1.5">開発パターン</p>
        <div className="flex gap-1">
          {DEV_PATTERNS.map((p) => (
            <button
              key={p}
              onClick={() => onUpdateProject({ devPattern: p })}
              className={`flex-1 py-1 text-xs rounded-lg border transition-colors ${
                project.devPattern === p
                  ? 'bg-purple-600 text-white border-purple-600'
                  : 'border-gray-300 text-gray-600 hover:border-purple-400'
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      <div className="mb-4">
        <p className="text-xs text-gray-500 mb-1.5">統計量</p>
        <div className="flex gap-1">
          {STAT_TYPES.map((s) => (
            <button
              key={s}
              onClick={() => onUpdateProject({ statType: s })}
              className={`flex-1 py-1 text-xs rounded-lg border transition-colors ${
                project.statType === s
                  ? 'bg-purple-600 text-white border-purple-600'
                  : 'border-gray-300 text-gray-600 hover:border-purple-400'
              }`}
            >
              {s}
            </button>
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
                <th className="text-right pb-1.5 font-medium">比率</th>
                <th className="text-right pb-1.5 font-medium">補正比率</th>
                <th className="text-right pb-1.5 font-medium">時間</th>
                <th className="text-right pb-1.5 font-medium">人日</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {rows.map((row) => (
                <tr key={row.phase}>
                  <td className="py-1.5 font-medium text-gray-700">{row.phase}</td>
                  <td className="py-1.5 text-right font-mono text-gray-500">
                    {(row.rawRatio * 100).toFixed(0)}%
                  </td>
                  <td className="py-1.5 text-right font-mono text-purple-700 font-medium">
                    {(row.normalizedRatio * 100).toFixed(1)}%
                  </td>
                  <td className="py-1.5 text-right font-mono text-gray-700">
                    {row.hours.toLocaleString()}h
                  </td>
                  <td className="py-1.5 text-right font-mono text-gray-700">
                    {row.days}d
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t border-gray-200">
                <td className="pt-1.5 font-semibold text-gray-700">合計</td>
                <td className="pt-1.5 text-right font-mono text-gray-500">
                  {(rawTotal * 100).toFixed(0)}%
                </td>
                <td className="pt-1.5 text-right font-mono text-purple-700 font-semibold">
                  100.0%
                </td>
                <td className="pt-1.5 text-right font-mono font-semibold text-gray-800">
                  {totalHours.toLocaleString()}h
                </td>
                <td className="pt-1.5 text-right font-mono font-semibold text-gray-800">
                  {(totalHours / 8).toFixed(1)}d
                </td>
              </tr>
            </tfoot>
          </table>
          <p className="text-xs text-gray-400 mt-2">
            ※比率列の合計（{(rawTotal * 100).toFixed(0)}%）を1.0に補正して配分
          </p>
        </>
      )}
    </div>
  );
}
