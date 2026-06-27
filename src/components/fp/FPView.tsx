import { useState } from 'react';
import { Plus, Settings, RotateCcw } from 'lucide-react';
import type { FPProject, FPItem, FPType, FPComplexity, FpWeightTable, PhaseName, DevPattern, StatType } from '../../types';
import FPItemRow from './FPItemRow';
import FPSummary from './FPSummary';
import { calcFP, DEFAULT_FP_WEIGHTS } from '../../utils/fpCalculator';
import { getPhaseBreakdown } from '../../utils/ipaData';

type Props = {
  project: FPProject;
  onAddItem: (item: Omit<FPItem, 'id'>) => void;
  onUpdateItem: (itemId: string, patch: Partial<FPItem>) => void;
  onDeleteItem: (itemId: string) => void;
  onUpdateProject: (patch: Partial<FPProject>) => void;
};

const FP_TYPES: FPType[] = ['EI', 'EO', 'EQ', 'ILF', 'EIF'];
const COMPLEXITIES: FPComplexity[] = ['Low', 'Medium', 'High'];
const DEV_PATTERNS: DevPattern[] = ['新規開発', '改良開発', '再開発'];
const STAT_TYPES: StatType[] = ['P25', '中央', 'P75', '平均'];
const TYPE_LABELS: Record<FPType, string> = {
  EI: '外部入力 (EI)', EO: '外部出力 (EO)', EQ: '外部照会 (EQ)', ILF: '内部論理ファイル (ILF)', EIF: '外部インタフェース (EIF)',
};

type SettingsDraft = {
  productivityFactor: number;
  hourlyRate: number;
  fpWeights: FpWeightTable;
};

function deepCopyWeights(w: FpWeightTable): FpWeightTable {
  return { EI: { ...w.EI }, EO: { ...w.EO }, EQ: { ...w.EQ }, ILF: { ...w.ILF }, EIF: { ...w.EIF } };
}

// ─── 費用計算タブ ───────────────────────────────────────────────────────────────
type CostPanelProps = { project: FPProject; onUpdateProject: (patch: Partial<FPProject>) => void };

function FPCostPanel({ project, onUpdateProject }: CostPanelProps) {
  // ローカルドラフト: 離脱時は破棄（blur 時に自動保存）
  const [ratesDraft, setRatesDraft] = useState<Record<PhaseName, number>>({ ...project.phaseRates });
  const [mgmtRatio, setMgmtRatio] = useState(project.managementRatio);
  const [mgmtRate, setMgmtRate] = useState(project.managementHourlyRate);

  const totalFP = project.items.reduce((s, i) => s + calcFP(i.type, i.complexity, project.fpWeights), 0);
  const totalHours = totalFP * project.productivityFactor;

  const { rows: phaseRows, rawTotal } = getPhaseBreakdown(totalHours, project.devPattern, project.statType);

  const phaseCostRows = phaseRows.map((r) => ({
    ...r,
    unitRate: ratesDraft[r.phase],
    cost: r.hours * ratesDraft[r.phase],
  }));
  const phaseSubtotalHours = phaseRows.reduce((s, r) => s + r.hours, 0);
  const phaseSubtotalCost = phaseCostRows.reduce((s, r) => s + r.cost, 0);

  const mgmtHours = Math.round(totalHours * (mgmtRatio / 100) * 10) / 10;
  const mgmtDays = Math.round(mgmtHours / 8 * 10) / 10;
  const mgmtCost = Math.round(mgmtHours * mgmtRate);

  const grandTotalHours = Math.round((phaseSubtotalHours + mgmtHours) * 10) / 10;
  const grandTotalDays = Math.round(grandTotalHours / 8 * 10) / 10;
  const grandTotalCost = Math.round(phaseSubtotalCost + mgmtCost);

  const hasCost = phaseCostRows.some((r) => r.unitRate > 0) || mgmtRate > 0;

  function saveRates(phase: PhaseName, val: number) {
    const next = { ...ratesDraft, [phase]: val };
    setRatesDraft(next);
    onUpdateProject({ phaseRates: next });
  }

  function saveMgmt(ratio: number, rate: number) {
    onUpdateProject({ managementRatio: ratio, managementHourlyRate: rate });
  }

  return (
    <div className="flex gap-6">
      {/* メインテーブル */}
      <div className="flex-1 min-w-0">
        {/* パターン・統計量セレクタ */}
        <div className="flex flex-wrap gap-4 mb-5">
          <div>
            <p className="text-xs text-gray-500 mb-1.5 font-medium">開発パターン</p>
            <div className="flex gap-1">
              {DEV_PATTERNS.map((p) => (
                <button key={p} onClick={() => onUpdateProject({ devPattern: p })}
                  className={`px-3 py-1.5 text-xs rounded-lg border transition-colors ${
                    project.devPattern === p ? 'bg-purple-600 text-white border-purple-600' : 'border-gray-300 text-gray-600 hover:border-purple-400'
                  }`}
                >{p}</button>
              ))}
            </div>
          </div>
          <div>
            <p className="text-xs text-gray-500 mb-1.5 font-medium">統計量</p>
            <div className="flex gap-1">
              {STAT_TYPES.map((s) => (
                <button key={s} onClick={() => onUpdateProject({ statType: s })}
                  className={`px-3 py-1.5 text-xs rounded-lg border transition-colors ${
                    project.statType === s ? 'bg-purple-600 text-white border-purple-600' : 'border-gray-300 text-gray-600 hover:border-purple-400'
                  }`}
                >{s}</button>
              ))}
            </div>
          </div>
        </div>

        {totalHours === 0 ? (
          <div className="text-center py-16 text-gray-400 bg-white border border-gray-200 rounded-xl">
            <p>FPアイテムを追加すると工程別工数・費用が表示されます</p>
          </div>
        ) : (
          <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-100">
                  <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500">工程</th>
                  <th className="px-3 py-2.5 text-right text-xs font-medium text-gray-400">IPA比率</th>
                  <th className="px-3 py-2.5 text-right text-xs font-medium text-gray-500">補正比率</th>
                  <th className="px-3 py-2.5 text-right text-xs font-medium text-gray-500">時間</th>
                  <th className="px-3 py-2.5 text-right text-xs font-medium text-gray-500">人日</th>
                  <th className="px-3 py-2.5 text-right text-xs font-medium text-gray-500 w-40">単価（円/時）</th>
                  <th className="px-4 py-2.5 text-right text-xs font-medium text-gray-500">費用（円）</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {phaseCostRows.map((row) => (
                  <tr key={row.phase} className="hover:bg-gray-50">
                    <td className="px-4 py-2.5 font-medium text-gray-800">{row.phase}</td>
                    <td className="px-3 py-2.5 text-right font-mono text-gray-400 text-xs">
                      {(row.rawRatio * 100).toFixed(1)}%
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono text-purple-700 text-sm">
                      {(row.normalizedRatio * 100).toFixed(1)}%
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono text-gray-700">{row.hours}h</td>
                    <td className="px-3 py-2.5 text-right font-mono text-gray-700">{row.days}d</td>
                    <td className="px-3 py-2">
                      <div className="flex items-center justify-end gap-1">
                        <span className="text-gray-400 text-xs">¥</span>
                        <input
                          type="number"
                          min={0}
                          step={100}
                          value={ratesDraft[row.phase]}
                          onChange={(e) => setRatesDraft((d) => ({ ...d, [row.phase]: parseInt(e.target.value) || 0 }))}
                          onBlur={(e) => saveRates(row.phase, parseInt(e.target.value) || 0)}
                          className="w-28 border border-gray-300 rounded px-2 py-1 text-sm text-right font-mono focus:outline-none focus:ring-1 focus:ring-purple-500"
                        />
                      </div>
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono text-gray-700">
                      {row.unitRate > 0 ? `¥${row.cost.toLocaleString()}` : <span className="text-gray-300">—</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-gray-200 bg-gray-50">
                  <td className="px-4 py-2.5 font-semibold text-gray-700">小計</td>
                  <td className="px-3 py-2.5 text-right font-mono text-gray-400 text-xs">
                    {(rawTotal * 100).toFixed(1)}%
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono font-semibold text-purple-700">100.0%</td>
                  <td className="px-3 py-2.5 text-right font-mono font-semibold text-gray-800">{phaseSubtotalHours.toFixed(1)}h</td>
                  <td className="px-3 py-2.5 text-right font-mono font-semibold text-gray-800">{(phaseSubtotalHours / 8).toFixed(1)}d</td>
                  <td></td>
                  <td className="px-4 py-2.5 text-right font-mono font-semibold text-gray-800">
                    {phaseSubtotalCost > 0 ? `¥${phaseSubtotalCost.toLocaleString()}` : <span className="text-gray-300">—</span>}
                  </td>
                </tr>
                <tr className="border-t border-amber-100 bg-amber-50">
                  <td className="px-4 py-2.5 font-medium text-amber-800">
                    <div className="flex items-center gap-2">
                      <span>管理工数</span>
                      <div className="flex items-center gap-1">
                        <input
                          type="number"
                          min={0}
                          max={100}
                          step={1}
                          value={mgmtRatio}
                          onChange={(e) => setMgmtRatio(parseFloat(e.target.value) || 0)}
                          onBlur={(e) => saveMgmt(parseFloat(e.target.value) || 0, mgmtRate)}
                          className="w-14 border border-amber-200 rounded px-1.5 py-0.5 text-sm text-right font-mono focus:outline-none focus:ring-1 focus:ring-amber-400 bg-white"
                        />
                        <span className="text-amber-700 text-sm">%</span>
                      </div>
                    </div>
                  </td>
                  <td></td>
                  <td className="px-3 py-2.5 text-right font-mono text-amber-600">—</td>
                  <td className="px-3 py-2.5 text-right font-mono text-amber-700">{mgmtHours}h</td>
                  <td className="px-3 py-2.5 text-right font-mono text-amber-700">{mgmtDays}d</td>
                  <td className="px-3 py-2">
                    <div className="flex items-center justify-end gap-1">
                      <span className="text-amber-400 text-xs">¥</span>
                      <input
                        type="number"
                        min={0}
                        step={100}
                        value={mgmtRate}
                        onChange={(e) => setMgmtRate(parseInt(e.target.value) || 0)}
                        onBlur={(e) => saveMgmt(mgmtRatio, parseInt(e.target.value) || 0)}
                        className="w-28 border border-amber-200 rounded px-2 py-1 text-sm text-right font-mono focus:outline-none focus:ring-1 focus:ring-amber-400 bg-white"
                      />
                    </div>
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono text-amber-700">
                    {mgmtRate > 0 ? `¥${mgmtCost.toLocaleString()}` : <span className="text-amber-200">—</span>}
                  </td>
                </tr>
                <tr className="border-t-2 border-gray-300 bg-gray-100">
                  <td className="px-4 py-3 font-bold text-gray-900" colSpan={3}>総合計</td>
                  <td className="px-3 py-3 text-right font-mono font-bold text-gray-900">{grandTotalHours}h</td>
                  <td className="px-3 py-3 text-right font-mono font-bold text-gray-900">{grandTotalDays}d</td>
                  <td></td>
                  <td className="px-4 py-3 text-right font-mono font-bold text-blue-700 text-base">
                    {hasCost && grandTotalCost > 0 ? `¥${grandTotalCost.toLocaleString()}` : <span className="text-gray-300 font-normal text-sm">—</span>}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}

        <p className="text-xs text-gray-400 mt-2">
          ※IPA統計 {project.devPattern}/{project.statType}：比率合計 {(rawTotal * 100).toFixed(1)}% を 100% に補正
        </p>
      </div>

      {/* 右サイドバー: コスト集計 */}
      <div className="w-64 shrink-0 space-y-3">
        <div className="bg-white border border-gray-200 rounded-xl p-4">
          <h3 className="text-sm font-semibold text-gray-700 mb-3">工程別費用集計</h3>
          <div className="space-y-2">
            <div className="flex justify-between items-center text-sm">
              <span className="text-gray-500">合計FP</span>
              <span className="font-bold text-purple-600">{totalFP} FP</span>
            </div>
            <div className="flex justify-between items-center text-sm">
              <span className="text-gray-500">合計工数</span>
              <span className="font-bold text-gray-700">{totalHours.toLocaleString()} h</span>
            </div>
            <div className="flex justify-between items-center text-sm border-t border-gray-100 pt-2">
              <span className="text-gray-500">工程小計</span>
              <span className="font-semibold text-gray-700">
                {phaseSubtotalCost > 0 ? `¥${phaseSubtotalCost.toLocaleString()}` : '—'}
              </span>
            </div>
            <div className="flex justify-between items-center text-sm">
              <span className="text-amber-600">管理工数費用</span>
              <span className="font-semibold text-amber-700">
                {mgmtCost > 0 ? `¥${mgmtCost.toLocaleString()}` : '—'}
              </span>
            </div>
            <div className="flex justify-between items-center text-sm border-t-2 border-gray-200 pt-2">
              <span className="font-bold text-gray-800">総合計</span>
              <span className="font-bold text-blue-700 text-base">
                {hasCost && grandTotalCost > 0 ? `¥${grandTotalCost.toLocaleString()}` : '—'}
              </span>
            </div>
            <div className="flex justify-between items-center text-sm">
              <span className="text-gray-500">総合計工数</span>
              <span className="font-bold text-gray-700">{grandTotalHours} h / {grandTotalDays} 人日</span>
            </div>
          </div>
        </div>
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-3">
          <p className="text-xs text-amber-700">単価欄を入力すると自動で費用を計算します。管理工数率・単価もインラインで変更できます。</p>
        </div>
      </div>
    </div>
  );
}

// ─── メインコンポーネント ────────────────────────────────────────────────────────
export default function FPView({ project, onAddItem, onUpdateItem, onDeleteItem, onUpdateProject }: Props) {
  const [pageTab, setPageTab] = useState<'fp' | 'cost'>('fp');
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
  });

  const filtered = filter === 'ALL' ? project.items : project.items.filter((i) => i.type === filter);

  function openSettings() {
    setSettingsDraft({
      productivityFactor: project.productivityFactor,
      hourlyRate: project.hourlyRate,
      fpWeights: deepCopyWeights(project.fpWeights),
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
    });
    setShowSettings(false);
  }

  function setWeight(type: FPType, complexity: FPComplexity, value: number) {
    setSettingsDraft((d) => ({
      ...d,
      fpWeights: { ...d.fpWeights, [type]: { ...d.fpWeights[type], [complexity]: value } },
    }));
  }

  function resetWeights() {
    setSettingsDraft((d) => ({ ...d, fpWeights: deepCopyWeights(DEFAULT_FP_WEIGHTS) }));
  }

  return (
    <div>
      {/* ページレベルタブ */}
      <div className="flex gap-0 mb-6 border-b border-gray-200">
        {([['fp', 'FP計算'], ['cost', '費用計算']] as const).map(([key, label]) => (
          <button
            key={key}
            onClick={() => setPageTab(key)}
            className={`px-5 py-2.5 text-sm font-medium transition-colors border-b-2 -mb-px ${
              pageTab === key
                ? 'border-purple-600 text-purple-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >{label}</button>
        ))}
      </div>

      {/* FP計算タブ */}
      {pageTab === 'fp' && (
        <div className="flex gap-6">
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <h2 className="text-base font-semibold text-gray-800">FPアイテム一覧</h2>
                <span className="text-xs text-gray-500">{project.items.length} 件</span>
              </div>
              <div className="flex gap-2">
                <button onClick={openSettings}
                  className="flex items-center gap-1 px-3 py-1.5 text-sm border border-gray-300 rounded-lg bg-white hover:bg-gray-50 text-gray-700">
                  <Settings size={14} />換算・重み設定
                </button>
                <button onClick={() => setAddingItem(true)}
                  className="flex items-center gap-1 px-3 py-1.5 text-sm bg-purple-600 text-white rounded-lg hover:bg-purple-700">
                  <Plus size={14} />アイテムを追加
                </button>
              </div>
            </div>

            <div className="flex gap-2 mb-4 flex-wrap">
              {(['ALL', ...FP_TYPES] as const).map((t) => (
                <button key={t} onClick={() => setFilter(t)}
                  className={`px-3 py-1 text-xs rounded-full border transition-colors ${
                    filter === t ? 'bg-purple-600 text-white border-purple-600' : 'border-gray-300 text-gray-600 hover:border-purple-400'
                  }`}>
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
                      <FPItemRow key={item.id} item={item}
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
                    <input autoFocus value={newItem.name}
                      onChange={(e) => setNewItem((n) => ({ ...n, name: e.target.value }))}
                      className="w-full border border-purple-300 rounded px-2 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-purple-500"
                      placeholder="機能名" />
                  </div>
                  <div className="w-52">
                    <label className="text-xs text-gray-600 block mb-1">種別</label>
                    <select value={newItem.type}
                      onChange={(e) => setNewItem((n) => ({ ...n, type: e.target.value as FPType }))}
                      className="w-full border border-purple-300 rounded px-2 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-purple-500">
                      {FP_TYPES.map((t) => <option key={t} value={t}>{TYPE_LABELS[t]}</option>)}
                    </select>
                  </div>
                  <div className="w-32">
                    <label className="text-xs text-gray-600 block mb-1">複雑度</label>
                    <select value={newItem.complexity}
                      onChange={(e) => setNewItem((n) => ({ ...n, complexity: e.target.value as FPComplexity }))}
                      className="w-full border border-purple-300 rounded px-2 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-purple-500">
                      {COMPLEXITIES.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                  <div className="flex-1 min-w-32">
                    <label className="text-xs text-gray-600 block mb-1">備考</label>
                    <input value={newItem.note}
                      onChange={(e) => setNewItem((n) => ({ ...n, note: e.target.value }))}
                      onKeyDown={(e) => e.key === 'Enter' && submitItem()}
                      className="w-full border border-purple-300 rounded px-2 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-purple-500"
                      placeholder="備考" />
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
            <FPSummary project={project} />
          </div>
        </div>
      )}

      {/* 費用計算タブ */}
      {pageTab === 'cost' && (
        <FPCostPanel key={`${project.id}-cost`} project={project} onUpdateProject={onUpdateProject} />
      )}

      {/* 換算・重み設定モーダル */}
      {showSettings && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-semibold text-gray-900 mb-1">換算・重み設定</h3>
            <p className="text-sm text-gray-500 mb-5">FPの計算パラメータを設定します</p>

            <div className="space-y-4 mb-6">
              <div>
                <label className="text-sm font-medium text-gray-700 block mb-1">FP当たりの工数（時間/FP）</label>
                <input type="number" min={0.1} step={0.5} value={settingsDraft.productivityFactor}
                  onChange={(e) => setSettingsDraft((d) => ({ ...d, productivityFactor: parseFloat(e.target.value) || 1 }))}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500" />
                <p className="text-xs text-gray-400 mt-1">標準的な値: 10〜20 時間/FP</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700 block mb-1">時間単価（円/時）</label>
                <div className="flex items-center gap-1">
                  <span className="text-gray-500">¥</span>
                  <input type="number" min={0} step={100} value={settingsDraft.hourlyRate}
                    onChange={(e) => setSettingsDraft((d) => ({ ...d, hourlyRate: parseInt(e.target.value) || 0 }))}
                    className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500" />
                </div>
              </div>
            </div>

            <div className="border-t border-gray-100 pt-4 mb-6">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h4 className="text-sm font-medium text-gray-700">FP重み付けテーブル</h4>
                  <p className="text-xs text-gray-400 mt-0.5">種別・複雑度ごとのFPポイント数</p>
                </div>
                <button onClick={resetWeights}
                  className="flex items-center gap-1 text-xs text-gray-500 hover:text-purple-600 border border-gray-300 hover:border-purple-400 px-2 py-1 rounded-lg">
                  <RotateCcw size={11} />デフォルトに戻す
                </button>
              </div>
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-xs text-gray-500">
                    <th className="text-left pb-2 font-medium">種別</th>
                    {COMPLEXITIES.map((c) => <th key={c} className="text-center pb-2 font-medium">{c}</th>)}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {FP_TYPES.map((t) => (
                    <tr key={t}>
                      <td className="py-1.5 pr-3 text-xs font-medium text-gray-600 w-16">{t}</td>
                      {COMPLEXITIES.map((c) => (
                        <td key={c} className="py-1.5 px-2">
                          <input type="number" min={1} max={99} value={settingsDraft.fpWeights[t][c]}
                            onChange={(e) => setWeight(t, c, parseInt(e.target.value) || 1)}
                            className="w-full border border-gray-300 rounded px-2 py-1 text-sm text-center font-mono focus:outline-none focus:ring-1 focus:ring-purple-500" />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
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
