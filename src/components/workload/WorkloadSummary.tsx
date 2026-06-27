import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import type { WorkloadProject } from '../../types';

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4'];

type Props = { project: WorkloadProject };

export default function WorkloadSummary({ project }: Props) {
  const allTasks = project.features.flatMap((f) => f.tasks);
  const totalHours = allTasks.reduce((s, t) => s + t.hours, 0);
  const totalDays = totalHours / 8;

  const roleMap: Record<string, { hours: number; cost: number }> = {};
  for (const t of allTasks) {
    if (!roleMap[t.role]) roleMap[t.role] = { hours: 0, cost: 0 };
    roleMap[t.role].hours += t.hours;
    roleMap[t.role].cost += t.hours * (project.hourlyRates[t.role] ?? 0);
  }
  const totalCost = Object.values(roleMap).reduce((s, r) => s + r.cost, 0);

  const featureData = project.features.map((f) => ({
    name: f.name.length > 10 ? f.name.slice(0, 10) + '…' : f.name,
    hours: f.tasks.reduce((s, t) => s + t.hours, 0),
  })).filter((d) => d.hours > 0);

  return (
    <div className="space-y-4">
      <div className="bg-white border border-gray-200 rounded-xl p-4">
        <h3 className="text-sm font-semibold text-gray-700 mb-3">合計サマリー</h3>
        <div className="space-y-2">
          <div className="flex justify-between items-center">
            <span className="text-sm text-gray-500">合計時間</span>
            <span className="font-bold text-blue-600">{totalHours.toLocaleString()} h</span>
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
      </div>

      {Object.keys(roleMap).length > 0 && (
        <div className="bg-white border border-gray-200 rounded-xl p-4">
          <h3 className="text-sm font-semibold text-gray-700 mb-3">役割別内訳</h3>
          <table className="w-full text-xs">
            <thead>
              <tr className="text-gray-500">
                <th className="text-left pb-1">役割</th>
                <th className="text-right pb-1">時間</th>
                <th className="text-right pb-1">費用</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {Object.entries(roleMap).map(([role, { hours, cost }]) => (
                <tr key={role}>
                  <td className="py-1.5 text-gray-700">{role || '未設定'}</td>
                  <td className="py-1.5 text-right font-mono text-gray-600">{hours}h</td>
                  <td className="py-1.5 text-right font-mono text-gray-600">
                    {cost > 0 ? `¥${cost.toLocaleString()}` : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {featureData.length > 0 && (
        <div className="bg-white border border-gray-200 rounded-xl p-4">
          <h3 className="text-sm font-semibold text-gray-700 mb-3">機能別工数</h3>
          <ResponsiveContainer width="100%" height={featureData.length * 36 + 20}>
            <BarChart data={featureData} layout="vertical" margin={{ left: 0, right: 30, top: 0, bottom: 0 }}>
              <XAxis type="number" tick={{ fontSize: 10 }} />
              <YAxis type="category" dataKey="name" tick={{ fontSize: 10 }} width={80} />
              <Tooltip formatter={(v) => [`${v}h`, '工数']} />
              <Bar dataKey="hours" radius={[0, 4, 4, 0]}>
                {featureData.map((_, i) => (
                  <Cell key={i} fill={COLORS[i % COLORS.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
