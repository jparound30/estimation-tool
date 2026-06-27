import { useState } from 'react';
import { Trash2, Check, X, Pencil } from 'lucide-react';
import type { Task } from '../../types';

type Props = {
  task: Task;
  hourlyRates: Record<string, number>;
  onUpdate: (patch: Partial<Task>) => void;
  onDelete: () => void;
};

export default function TaskRow({ task, hourlyRates, onUpdate, onDelete }: Props) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(task);

  function save() {
    onUpdate(draft);
    setEditing(false);
  }

  function cancel() {
    setDraft(task);
    setEditing(false);
  }

  const cost = task.hours * (hourlyRates[task.role] ?? 0);

  if (editing) {
    return (
      <tr className="bg-blue-50">
        <td className="px-3 py-2">
          <input
            autoFocus
            value={draft.name}
            onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))}
            className="w-full border border-blue-300 rounded px-2 py-1 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
            placeholder="タスク名"
          />
        </td>
        <td className="px-3 py-2">
          <input
            value={draft.role}
            onChange={(e) => setDraft((d) => ({ ...d, role: e.target.value }))}
            className="w-full border border-blue-300 rounded px-2 py-1 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
            placeholder="SE, PG..."
            list="roles-list"
          />
        </td>
        <td className="px-3 py-2">
          <input
            type="number"
            min={0}
            step={0.5}
            value={draft.hours}
            onChange={(e) => setDraft((d) => ({ ...d, hours: parseFloat(e.target.value) || 0 }))}
            className="w-full border border-blue-300 rounded px-2 py-1 text-sm text-right focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
        </td>
        <td className="px-3 py-2 text-right text-sm text-gray-500">
          {(draft.hours / 8).toFixed(1)}
        </td>
        <td className="px-3 py-2">
          <input
            value={draft.note}
            onChange={(e) => setDraft((d) => ({ ...d, note: e.target.value }))}
            className="w-full border border-blue-300 rounded px-2 py-1 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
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
      <td className="px-3 py-2 text-sm text-gray-800">{task.name}</td>
      <td className="px-3 py-2 text-sm">
        <span className="px-2 py-0.5 bg-gray-100 text-gray-700 rounded text-xs">{task.role || '—'}</span>
      </td>
      <td className="px-3 py-2 text-sm text-right font-mono">{task.hours.toLocaleString()}</td>
      <td className="px-3 py-2 text-sm text-right text-gray-500 font-mono">{(task.hours / 8).toFixed(1)}</td>
      <td className="px-3 py-2 text-sm text-gray-500 truncate max-w-xs">{task.note}</td>
      <td className="px-3 py-2">
        <div className="flex gap-1 justify-end opacity-0 group-hover:opacity-100 transition-opacity">
          <span className="text-xs text-gray-400 mr-1">
            {cost > 0 ? `¥${cost.toLocaleString()}` : ''}
          </span>
          <button onClick={() => setEditing(true)} className="p-1 text-blue-500 hover:bg-blue-100 rounded"><Pencil size={13} /></button>
          <button onClick={onDelete} className="p-1 text-red-400 hover:bg-red-50 rounded"><Trash2 size={13} /></button>
        </div>
      </td>
    </tr>
  );
}
