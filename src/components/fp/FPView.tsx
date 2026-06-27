import { useState } from 'react';
import { Plus, Settings, RotateCcw } from 'lucide-react';
import type { FPProject, FPItem, FPType, FPComplexity, FpWeightTable, PhaseName } from '../../types';
import FPItemRow from './FPItemRow';
import FPSummary from './FPSummary';
import { calcFP, DEFAULT_FP_WEIGHTS } from '../../utils/fpCalculator';
import { PHASE_NAMES } from '../../utils/ipaData';

type Props = {
  project: FPProject;
  onAddItem: (item: Omit<FPItem, 'id'>) => void;
  onUpdateItem: (itemId: string, patch: Partial<FPItem>) => void;
  onDeleteItem: (itemId: string) => void;
  onUpdateProject: (patch: Partial<FPProject>) => void;
};

const FP_TYPES: FPType[] = ['EI', 'EO', 'EQ', 'ILF', 'EIF'];
const COMPLEXITIES: FPComplexity[] = ['Low', 'Medium', 'High'];

const TYPE_LABELS: Record<FPType, string> = {
  EI: '外部入力 (EI)', EO: '外部出力 (EO)', EQ: '外部照会 (EQ)', ILF: '内部論理ファイル (ILF)', EIF: '外部インタフェース (EIF)',
};

type SettingsDraft = {
  productivityFactor: number;
  hourlyRate: number;
  fpWeights: FpWeightTable;
  phaseRates: Record<PhaseName, number>;
  managementRatio: number;
  managementHourlyRate: number;
};

function deepCopyWeights(w: FpWeightTable): FpWeightTable {
  return {
    EI:  { ...w.EI },
    EO:  { ...w.EO },
    EQ:  { ...w.EQ },
    ILF: { ...w.ILF },
    EIF: { ...w.EIF },
  };
}

export default function FPView({ project, onAddItem, onUpdateItem, onDeleteItem, onUpdateProject }: Props) {
  const [filter, setFilter] = useState<FPType | 'ALL'>('ALL');
  const [addingItem, setAddingItem] = useState(false);
  const [newItem, setNewItem] = useState<{ name: string; type: FPType; complexity: FPComplexity; note: string }>({
    name: '', type: 'EI', complexity: 'Medium', note: '',
  });
  const [showSettings, setShowSettings] = useState(false);
  const [settingsDraft, setSettingsDraft] = useState<SettingsDraft>({
    productivityFactor: project.productivityFactor,
    hourlyRate: project.hourlyRate,
    fpWeights: deepCopyWeights(project.fpWeights),
    phaseRates: { ...project.phaseRates },
    managementRatio: project.managementRatio,
    managementHourlyRate: project.managementHourlyRate,
  });

  const filtered = filter === 'ALL' ? project.items : project.items.filter((i) => i.type === filter);

  function openSettings() {
    setSettingsDraft({
      productivityFactor: project.productivityFactor,
      hourlyRate: project.hourlyRate,
      fpWeights: deepCopyWeights(project.fpWeights),
      phaseRates: { ...project.phaseRates },
      managementRatio: project.managementRatio,
      managementHourlyRate: project.managementHourlyRate,
    });
    setShowSettings(true);
  }

  function submitItem() {
    if (!newItem.name.trim()) return;
    onAddItem({ ...newItem, name: newItem.name.trim() });
    setNewItem({ name: '', type: 'EI', complexity: 'Medium', note: '' });
    setAddingItem(false);
  }

  function saveSettings() {
    onUpdateProject({
      productivityFactor: settingsDraft.productivityFactor,
      hourlyRate: settingsDraft.hourlyRate,
      fpWeights: settingsDraft.fpWeights,
      phaseRates: settingsDraft.phaseRates,
      managementRatio: settingsDraft.managementRatio,
      managementHourlyRate: settingsDraft.managementHourlyRate,
    });
    setShowSettings(false);
  }

  function setWeight(type: FPType, complexity: FPComplexity, value: number) {
    setSettingsDraft((d) => ({
      ...d,
      fpWeights: {
        ...d.fpWeights,
        [type]: { ...d.fpWeights[type], [complexity]: value },
      },
    }));
  }

  function resetWeights() {
    setSettingsDraft((d) => ({ ...d, fpWeights: deepCopyWeights(DEFAULT_FP_WEIGHTS) }));
  }

  return (
    <div className="flex gap-6">
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-semibold text-gray-800">FPアイテム一覧</h2>
            <span className="text-xs text-gray-500">{project.items.length} 件</span>
          </div>
          <div className="flex gap-2">
            <button
              onClick={openSettings}
              className="flex items-center gap-1 px-3 py-1.5 text-sm border border-gray-300 rounded-lg bg-white hover:bg-gray-50 text-gray-700"
            >
              <Settings size={14} />
              換算・重み設定
            </button>
            <button
              onClick={() => setAddingItem(true)}
              className="flex items-center gap-1 px-3 py-1.5 text-sm bg-purple-600 text-white rounded-lg hover:bg-purple-700"
            >
              <Plus size={14} />
              アイテムを追加
            </button>
          </div>
        </div>

        <div className="flex gap-2 mb-4 flex-wrap">
          {(['ALL', ...FP_TYPES] as const).map((t) => (
            <button
              key={t}
              onClick={() => setFilter(t)}
              className={`px-3 py-1 text-xs rounded-full border transition-colors ${
                filter === t ? 'bg-purple-600 text-white border-purple-600' : 'border-gray-300 text-gray-600 hover:border-purple-400'
              }`}
            >
              {t === 'ALL' ? '全て' : t}
              {t !== 'ALL' && ` (${project.items.filter((i) => i.type === t).length})`}
            </button>
          ))}
        </div>

        <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
          {filtered.length > 0 ? (
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-100">
                  <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 w-64">名前</th>
                  <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 w-48">種別</th>
                  <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 w-28">複雑度</th>
                  <th className="px-3 py-2 text-center text-xs font-medium text-gray-500 w-16">FP</th>
                  <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">備考</th>
                  <th className="px-3 py-2 w-48"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map((item) => (
                  <FPItemRow
                    key={item.id}
                    item={item}
                    productivityFactor={project.productivityFactor}
                    hourlyRate={project.hourlyRate}
                    fpWeights={project.fpWeights}
                    onUpdate={(patch) => onUpdateItem(item.id, patch)}
                    onDelete={() => onDeleteItem(item.id)}
                  />
                ))}
              </tbody>
              <tfoot>
                <tr className="bg-purple-50 border-t-2 border-purple-100">
                  <td className="px-3 py-2 text-sm font-semibold text-gray-700" colSpan={3}>合計</td>
                  <td className="px-3 py-2 text-center font-bold font-mono text-purple-700">
                    {filtered.reduce((s, i) => s + calcFP(i.type, i.complexity, project.fpWeights), 0)}
                  </td>
                  <td colSpan={2}></td>
                </tr>
              </tfoot>
            </table>
          ) : (
            <div className="text-center py-16 text-gray-400">
              <p>アイテムがありません</p>
              <p className="text-sm mt-1">「アイテムを追加」ボタンで入力してください</p>
            </div>
          )}
        </div>

        {addingItem && (
          <div className="mt-3 bg-purple-50 border border-purple-200 rounded-xl p-4">
            <h3 className="text-sm font-medium text-gray-700 mb-3">新規FPアイテム追加</h3>
            <div className="flex gap-3 flex-wrap">
              <div className="flex-1 min-w-48">
                <label className="text-xs text-gray-600 block mb-1">名前</label>
                <input
                  autoFocus
                  value={newItem.name}
                  onChange={(e) => setNewItem((n) => ({ ...n, name: e.target.value }))}
                  className="w-full border border-purple-300 rounded px-2 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-purple-500"
                  placeholder="機能名"
                />
              </div>
              <div className="w-52">
                <label className="text-xs text-gray-600 block mb-1">種別</label>
                <select
                  value={newItem.type}
                  onChange={(e) => setNewItem((n) => ({ ...n, type: e.target.value as FPType }))}
                  className="w-full border border-purple-300 rounded px-2 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-purple-500"
                >
                  {FP_TYPES.map((t) => <option key={t} value={t}>{TYPE_LABELS[t]}</option>)}
                </select>
              </div>
              <div className="w-32">
                <label className="text-xs text-gray-600 block mb-1">複雑度</label>
                <select
                  value={newItem.complexity}
                  onChange={(e) => setNewItem((n) => ({ ...n, complexity: e.target.value as FPComplexity }))}
                  className="w-full border border-purple-300 rounded px-2 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-purple-500"
                >
                  {COMPLEXITIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="flex-1 min-w-32">
                <label className="text-xs text-gray-600 block mb-1">備考</label>
                <input
                  value={newItem.note}
                  onChange={(e) => setNewItem((n) => ({ ...n, note: e.target.value }))}
                  onKeyDown={(e) => e.key === 'Enter' && submitItem()}
                  className="w-full border border-purple-300 rounded px-2 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-purple-500"
                  placeholder="備考"
                />
              </div>
              <div className="flex items-end gap-2">
                <div className="text-center">
                  <label className="text-xs text-gray-600 block mb-1">FP</label>
                  <span className="text-lg font-bold text-purple-700 w-10 block text-center">
                    {calcFP(newItem.type, newItem.complexity, project.fpWeights)}
                  </span>
                </div>
                <button onClick={submitItem} className="px-3 py-1.5 bg-purple-600 text-white text-sm rounded hover:bg-purple-700 mb-0.5">追加</button>
                <button onClick={() => setAddingItem(false)} className="px-3 py-1.5 border border-gray-300 text-sm rounded hover:bg-gray-100 mb-0.5">キャンセル</button>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="w-80 shrink-0">
        <FPSummary project={project} onUpdateProject={onUpdateProject} />
      </div>

      {showSettings && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-semibold text-gray-900 mb-1">換算・重み設定</h3>
            <p className="text-sm text-gray-500 mb-5">FPの計算パラメータを設定します</p>

            <div className="space-y-4 mb-6">
              <div>
                <label className="text-sm font-medium text-gray-700 block mb-1">FP当たりの工数（時間/FP）</label>
                <input
                  type="number"
                  min={0.1}
                  step={0.5}
                  value={settingsDraft.productivityFactor}
                  onChange={(e) => setSettingsDraft((d) => ({ ...d, productivityFactor: parseFloat(e.target.value) || 1 }))}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
                <p className="text-xs text-gray-400 mt-1">標準的な値: 10〜20 時間/FP</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700 block mb-1">時間単価（円/時）</label>
                <div className="flex items-center gap-1">
                  <span className="text-gray-500">¥</span>
                  <input
                    type="number"
                    min={0}
                    step={100}
                    value={settingsDraft.hourlyRate}
                    onChange={(e) => setSettingsDraft((d) => ({ ...d, hourlyRate: parseInt(e.target.value) || 0 }))}
                    className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>
              </div>
            </div>

            <div className="border-t border-gray-100 pt-4 mb-6">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h4 className="text-sm font-medium text-gray-700">FP重み付けテーブル</h4>
                  <p className="text-xs text-gray-400 mt-0.5">種別・複雑度ごとのFPポイント数</p>
                </div>
                <button
                  onClick={resetWeights}
                  className="flex items-center gap-1 text-xs text-gray-500 hover:text-purple-600 border border-gray-300 hover:border-purple-400 px-2 py-1 rounded-lg"
                >
                  <RotateCcw size={11} />
                  デフォルトに戻す
                </button>
              </div>
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-xs text-gray-500">
                    <th className="text-left pb-2 font-medium">種別</th>
                    {COMPLEXITIES.map((c) => (
                      <th key={c} className="text-center pb-2 font-medium">{c}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {FP_TYPES.map((t) => (
                    <tr key={t}>
                      <td className="py-1.5 pr-3 text-xs font-medium text-gray-600 w-16">{t}</td>
                      {COMPLEXITIES.map((c) => (
                        <td key={c} className="py-1.5 px-2">
                          <input
                            type="number"
                            min={1}
                            max={99}
                            value={settingsDraft.fpWeights[t][c]}
                            onChange={(e) => setWeight(t, c, parseInt(e.target.value) || 1)}
                            className="w-full border border-gray-300 rounded px-2 py-1 text-sm text-center font-mono focus:outline-none focus:ring-1 focus:ring-purple-500"
                          />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="border-t border-gray-100 pt-4 mb-6">
              <h4 className="text-sm font-medium text-gray-700 mb-0.5">工程別単価</h4>
              <p className="text-xs text-gray-400 mb-3">各工程の時間単価（円/時）。0 の場合は費用非表示</p>
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-xs text-gray-500">
                    <th className="text-left pb-2 font-medium">工程</th>
                    <th className="text-right pb-2 font-medium">単価（円/時）</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {PHASE_NAMES.map((phase) => (
                    <tr key={phase}>
                      <td className="py-1.5 text-xs text-gray-700">{phase}</td>
                      <td className="py-1.5">
                        <div className="flex items-center gap-1 justify-end">
                          <span className="text-gray-400 text-xs">¥</span>
                          <input
                            type="number"
                            min={0}
                            step={100}
                            value={settingsDraft.phaseRates[phase]}
                            onChange={(e) => setSettingsDraft((d) => ({
                              ...d,
                              phaseRates: { ...d.phaseRates, [phase]: parseInt(e.target.value) || 0 },
                            }))}
                            className="w-36 border border-gray-300 rounded px-2 py-1 text-sm text-right font-mono focus:outline-none focus:ring-1 focus:ring-purple-500"
                          />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="border-t border-gray-100 pt-4 mb-6">
              <h4 className="text-sm font-medium text-gray-700 mb-0.5">管理工数</h4>
              <p className="text-xs text-gray-400 mb-3">全工程合計工数に対する割合で計上</p>
              <div className="space-y-3">
                <div>
                  <label className="text-sm text-gray-600 block mb-1">管理工数率（%）</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={0}
                      max={100}
                      step={1}
                      value={settingsDraft.managementRatio}
                      onChange={(e) => setSettingsDraft((d) => ({ ...d, managementRatio: parseFloat(e.target.value) || 0 }))}
                      className="w-28 border border-gray-300 rounded-lg px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-purple-500"
                    />
                    <span className="text-sm text-gray-500">%</span>
                  </div>
                </div>
                <div>
                  <label className="text-sm text-gray-600 block mb-1">管理工数単価（円/時）</label>
                  <div className="flex items-center gap-1">
                    <span className="text-gray-500">¥</span>
                    <input
                      type="number"
                      min={0}
                      step={100}
                      value={settingsDraft.managementHourlyRate}
                      onChange={(e) => setSettingsDraft((d) => ({ ...d, managementHourlyRate: parseInt(e.target.value) || 0 }))}
                      className="w-36 border border-gray-300 rounded-lg px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-purple-500"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="flex gap-3 justify-end">
              <button onClick={() => setShowSettings(false)} className="px-4 py-2 text-sm text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50">キャンセル</button>
              <button onClick={saveSettings} className="px-4 py-2 text-sm bg-purple-600 text-white rounded-lg hover:bg-purple-700">保存</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
