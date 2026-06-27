import { useState } from 'react';
import { ChevronDown, ChevronRight, Plus, Trash2, Pencil, Check, X } from 'lucide-react';
import type { Feature, Task } from '../../types';
import TaskRow from './TaskRow';

type Props = {
  feature: Feature;
  hourlyRates: Record<string, number>;
  onUpdateFeature: (name: string) => void;
  onDeleteFeature: () => void;
  onAddTask: (task: Omit<Task, 'id'>) => void;
  onUpdateTask: (taskId: string, patch: Partial<Task>) => void;
  onDeleteTask: (taskId: string) => void;
};

const DEFAULT_ROLES = ['PM', 'SE', 'PG', 'デザイナー', 'テスター', 'インフラ'];

export default function FeatureSection({ feature, hourlyRates, onUpdateFeature, onDeleteFeature, onAddTask, onUpdateTask, onDeleteTask }: Props) {
  const [open, setOpen] = useState(true);
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(feature.name);
  const [addingTask, setAddingTask] = useState(false);
  const [newTask, setNewTask] = useState({ name: '', role: '', hours: 8, note: '' });

  const totalHours = feature.tasks.reduce((s, t) => s + t.hours, 0);

  function saveName() {
    if (nameDraft.trim()) onUpdateFeature(nameDraft.trim());
    setEditingName(false);
  }

  function submitTask() {
    if (!newTask.name.trim()) return;
    onAddTask({ ...newTask, name: newTask.name.trim(), role: newTask.role.trim() });
    setNewTask({ name: '', role: '', hours: 8, note: '' });
    setAddingTask(false);
  }

  return (
    <div className="border border-gray-200 rounded-xl overflow-hidden mb-3">
      <div className="bg-gray-50 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <button onClick={() => setOpen((v) => !v)} className="text-gray-500 hover:text-gray-700">
            {open ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
          </button>
          {editingName ? (
            <div className="flex items-center gap-2">
              <input
                autoFocus
                value={nameDraft}
                onChange={(e) => setNameDraft(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') saveName(); if (e.key === 'Escape') setEditingName(false); }}
                className="border border-blue-300 rounded px-2 py-0.5 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
              <button onClick={saveName} className="p-1 text-green-600 hover:bg-green-100 rounded"><Check size={13} /></button>
              <button onClick={() => setEditingName(false)} className="p-1 text-gray-500 hover:bg-gray-100 rounded"><X size={13} /></button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <span className="font-medium text-gray-800 text-sm">{feature.name}</span>
              <button onClick={() => setEditingName(true)} className="text-gray-400 hover:text-blue-500 p-0.5"><Pencil size={12} /></button>
            </div>
          )}
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-gray-500">{feature.tasks.length} タスク</span>
          <span className="text-xs font-medium text-blue-600">{totalHours.toLocaleString()} h / {(totalHours / 8).toFixed(1)} 人日</span>
          <button onClick={onDeleteFeature} className="text-gray-400 hover:text-red-500 p-1"><Trash2 size={14} /></button>
        </div>
      </div>

      {open && (
        <div>
          {feature.tasks.length > 0 && (
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-100">
                  <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 w-64">タスク名</th>
                  <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 w-24">役割</th>
                  <th className="px-3 py-2 text-right text-xs font-medium text-gray-500 w-20">時間</th>
                  <th className="px-3 py-2 text-right text-xs font-medium text-gray-500 w-20">人日</th>
                  <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">備考</th>
                  <th className="px-3 py-2 w-32"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {feature.tasks.map((task) => (
                  <TaskRow
                    key={task.id}
                    task={task}
                    hourlyRates={hourlyRates}
                    onUpdate={(patch) => onUpdateTask(task.id, patch)}
                    onDelete={() => onDeleteTask(task.id)}
                  />
                ))}
              </tbody>
            </table>
          )}

          {addingTask ? (
            <div className="p-3 border-t border-gray-100 bg-blue-50">
              <datalist id="roles-list">
                {DEFAULT_ROLES.map((r) => <option key={r} value={r} />)}
              </datalist>
              <div className="flex gap-2 items-end">
                <div className="flex-1">
                  <label className="text-xs text-gray-600 block mb-1">タスク名</label>
                  <input
                    autoFocus
                    value={newTask.name}
                    onChange={(e) => setNewTask((n) => ({ ...n, name: e.target.value }))}
                    className="w-full border border-blue-300 rounded px-2 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
                    placeholder="タスク名"
                  />
                </div>
                <div className="w-28">
                  <label className="text-xs text-gray-600 block mb-1">役割</label>
                  <input
                    value={newTask.role}
                    onChange={(e) => setNewTask((n) => ({ ...n, role: e.target.value }))}
                    className="w-full border border-blue-300 rounded px-2 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
                    placeholder="SE, PG..."
                    list="roles-list"
                  />
                </div>
                <div className="w-24">
                  <label className="text-xs text-gray-600 block mb-1">時間</label>
                  <input
                    type="number"
                    min={0}
                    step={0.5}
                    value={newTask.hours}
                    onChange={(e) => setNewTask((n) => ({ ...n, hours: parseFloat(e.target.value) || 0 }))}
                    className="w-full border border-blue-300 rounded px-2 py-1.5 text-sm text-right focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>
                <div className="flex-1">
                  <label className="text-xs text-gray-600 block mb-1">備考</label>
                  <input
                    value={newTask.note}
                    onChange={(e) => setNewTask((n) => ({ ...n, note: e.target.value }))}
                    onKeyDown={(e) => e.key === 'Enter' && submitTask()}
                    className="w-full border border-blue-300 rounded px-2 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
                    placeholder="備考"
                  />
                </div>
                <button onClick={submitTask} className="px-3 py-1.5 bg-blue-600 text-white text-sm rounded hover:bg-blue-700">追加</button>
                <button onClick={() => setAddingTask(false)} className="px-3 py-1.5 border border-gray-300 text-sm rounded hover:bg-gray-100">キャンセル</button>
              </div>
            </div>
          ) : (
            <div className="p-3 border-t border-gray-100">
              <button
                onClick={() => setAddingTask(true)}
                className="flex items-center gap-1 text-sm text-blue-600 hover:text-blue-700 hover:bg-blue-50 px-2 py-1 rounded"
              >
                <Plus size={14} />
                タスクを追加
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
