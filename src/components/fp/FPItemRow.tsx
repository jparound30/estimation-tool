import { useState } from 'react';
import { Pencil, Trash2, Check, X } from 'lucide-react';
import type { FPItem, FPType, FPComplexity, FpWeightTable } from '../../types';
import { calcFP } from '../../utils/fpCalculator';

type Props = {
  item: FPItem;
  productivityFactor: number;
  hourlyRate: number;
  fpWeights: FpWeightTable;
  onUpdate: (patch: Partial<FPItem>) => void;
  onDelete: () => void;
};

const FP_TYPES: FPType[] = ['EI', 'EO', 'EQ', 'ILF', 'EIF'];
const COMPLEXITIES: FPComplexity[] = ['Low', 'Medium', 'High'];

const TYPE_LABELS: Record<FPType, string> = {
  EI: '外部入力', EO: '外部出力', EQ: '外部照会', ILF: '内部論理ファイル', EIF: '外部インタフェース',
};

const COMPLEXITY_COLORS: Record<FPComplexity, string> = {
  Low: 'bg-green-100 text-green-700',
  Medium: 'bg-yellow-100 text-yellow-700',
  High: 'bg-red-100 text-red-700',
};

export default function FPItemRow({ item, productivityFactor, hourlyRate, fpWeights, onUpdate, onDelete }: Props) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(item);

  const fp = calcFP(item.type, item.complexity, fpWeights);
  const hours = fp * productivityFactor;
  const cost = hours * hourlyRate;

  function save() {
    onUpdate(draft);
    setEditing(false);
  }

  function cancel() {
    setDraft(item);
    setEditing(false);
  }

  if (editing) {
    return (
      <tr className="bg-purple-50">
        <td className="px-3 py-2">
          <input
            autoFocus
            value={draft.name}
            onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))}
            className="w-full border border-purple-300 rounded px-2 py-1 text-sm focus:outline-none focus:ring-1 focus:ring-purple-500"
            placeholder="機能名"
          />
        </td>
        <td className="px-3 py-2">
          <select
            value={draft.type}
            onChange={(e) => setDraft((d) => ({ ...d, type: e.target.value as FPType }))}
            className="w-full border border-purple-300 rounded px-2 py-1 text-sm focus:outline-none focus:ring-1 focus:ring-purple-500"
          >
            {FP_TYPES.map((t) => <option key={t} value={t}>{t} — {TYPE_LABELS[t]}</option>)}
          </select>
        </td>
        <td className="px-3 py-2">
          <select
            value={draft.complexity}
            onChange={(e) => setDraft((d) => ({ ...d, complexity: e.target.value as FPComplexity }))}
            className="w-full border border-purple-300 rounded px-2 py-1 text-sm focus:outline-none focus:ring-1 focus:ring-purple-500"
          >
            {COMPLEXITIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </td>
        <td className="px-3 py-2 text-center text-sm font-mono font-bold text-purple-700">
          {calcFP(draft.type, draft.complexity, fpWeights)}
        </td>
        <td className="px-3 py-2">
          <input
            value={draft.note}
            onChange={(e) => setDraft((d) => ({ ...d, note: e.target.value }))}
            className="w-full border border-purple-300 rounded px-2 py-1 text-sm focus:outline-none focus:ring-1 focus:ring-purple-500"
            placeholder="備考"
          />
        </td>
        <td className="px-3 py-2">
          <div className="flex gap-1 justify-end">
            <button onClick={save} className="p-1 text-green-600 hover:bg-green-100 rounded"><Check size={14} /></button>
            <button onClick={cancel} className="p-1 text-gray-500 hover:bg-gray-100 rounded"><X size={14} /></button>
          </div>
        </td>
      </tr>
    );
  }

  return (
    <tr className="hover:bg-gray-50 group">
      <td className="px-3 py-2 text-sm text-gray-800">{item.name}</td>
      <td className="px-3 py-2">
        <span className="text-xs font-medium bg-purple-100 text-purple-700 px-2 py-0.5 rounded">
          {item.type}
        </span>
        <span className="text-xs text-gray-400 ml-1">{TYPE_LABELS[item.type]}</span>
      </td>
      <td className="px-3 py-2">
        <span className={`text-xs px-2 py-0.5 rounded ${COMPLEXITY_COLORS[item.complexity]}`}>
          {item.complexity}
        </span>
      </td>
      <td className="px-3 py-2 text-center font-bold font-mono text-purple-700">{fp}</td>
      <td className="px-3 py-2 text-sm text-gray-500">{item.note}</td>
      <td className="px-3 py-2">
        <div className="flex items-center gap-1 justify-end opacity-0 group-hover:opacity-100 transition-opacity">
          <span className="text-xs text-gray-400">{hours}h / ¥{cost.toLocaleString()}</span>
          <button onClick={() => setEditing(true)} className="p-1 text-purple-500 hover:bg-purple-100 rounded"><Pencil size={13} /></button>
          <button onClick={onDelete} className="p-1 text-red-400 hover:bg-red-50 rounded"><Trash2 size={13} /></button>
        </div>
      </td>
    </tr>
  );
}
