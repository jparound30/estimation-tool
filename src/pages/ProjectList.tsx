import { useState, useRef } from 'react';
import { Plus, Upload, Trash2, Clock, Layers } from 'lucide-react';
import type { Project } from '../types';
import { readJsonFile } from '../utils/exportJson';
import { exportJson } from '../utils/exportJson';

type Props = {
  projects: Project[];
  onOpen: (id: string) => void;
  onAdd: (type: 'workload' | 'fp', name: string, description: string) => void;
  onDelete: (id: string) => void;
  onImport: (projects: Project[]) => void;
};

function ProjectSummary({ project }: { project: Project }) {
  if (project.type === 'workload') {
    const total = project.features.flatMap((f) => f.tasks).reduce((s, t) => s + t.hours, 0);
    const tasks = project.features.flatMap((f) => f.tasks).length;
    return (
      <div className="text-sm text-gray-500 flex gap-4 mt-1">
        <span>{project.features.length} 機能</span>
        <span>{tasks} タスク</span>
        <span className="font-medium text-blue-600">{total.toLocaleString()} h</span>
      </div>
    );
  } else {
    return (
      <div className="text-sm text-gray-500 flex gap-4 mt-1">
        <span>{project.items.length} アイテム</span>
        <span className="font-medium text-purple-600">{project.items.length > 0 ? `FP計算あり` : 'アイテムなし'}</span>
      </div>
    );
  }
}

export default function ProjectList({ projects, onOpen, onAdd, onDelete, onImport }: Props) {
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ type: 'workload' as 'workload' | 'fp', name: '', description: '' });
  const fileRef = useRef<HTMLInputElement>(null);

  function handleCreate() {
    if (!form.name.trim()) return;
    onAdd(form.type, form.name.trim(), form.description.trim());
    setShowModal(false);
    setForm({ type: 'workload', name: '', description: '' });
  }

  async function handleImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const data = await readJsonFile(file);
      onImport(data);
    } catch {
      alert('JSONファイルの読み込みに失敗しました');
    }
    e.target.value = '';
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto px-6 py-10">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">プロジェクト一覧</h1>
            <p className="text-gray-500 text-sm mt-1">工数・ファンクションポイント見積もりの管理</p>
          </div>
          <div className="flex gap-3">
            <button
              onClick={() => exportJson(projects)}
              className="flex items-center gap-2 px-4 py-2 text-sm border border-gray-300 rounded-lg bg-white hover:bg-gray-50 text-gray-700"
            >
              全件エクスポート
            </button>
            <button
              onClick={() => fileRef.current?.click()}
              className="flex items-center gap-2 px-4 py-2 text-sm border border-gray-300 rounded-lg bg-white hover:bg-gray-50 text-gray-700"
            >
              <Upload size={15} />
              JSONインポート
            </button>
            <input ref={fileRef} type="file" accept=".json" className="hidden" onChange={handleImport} />
            <button
              onClick={() => setShowModal(true)}
              className="flex items-center gap-2 px-4 py-2 text-sm bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium"
            >
              <Plus size={15} />
              新規プロジェクト
            </button>
          </div>
        </div>

        {projects.length === 0 ? (
          <div className="text-center py-24 text-gray-400">
            <p className="text-lg">プロジェクトがありません</p>
            <p className="text-sm mt-1">「新規プロジェクト」ボタンで作成してください</p>
          </div>
        ) : (
          <div className="grid gap-4">
            {projects.map((p) => (
              <div
                key={p.id}
                className="bg-white border border-gray-200 rounded-xl p-5 hover:shadow-md transition-shadow cursor-pointer"
                onClick={() => onOpen(p.id)}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-lg ${p.type === 'workload' ? 'bg-blue-50 text-blue-600' : 'bg-purple-50 text-purple-600'}`}>
                      {p.type === 'workload' ? <Clock size={18} /> : <Layers size={18} />}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h2 className="font-semibold text-gray-900">{p.name}</h2>
                        <span className={`text-xs px-2 py-0.5 rounded-full ${p.type === 'workload' ? 'bg-blue-100 text-blue-700' : 'bg-purple-100 text-purple-700'}`}>
                          {p.type === 'workload' ? '工数法' : 'FP法'}
                        </span>
                      </div>
                      {p.description && <p className="text-sm text-gray-500 mt-0.5">{p.description}</p>}
                      <ProjectSummary project={p} />
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-gray-400">{p.createdAt.slice(0, 10)}</span>
                    <button
                      onClick={(e) => { e.stopPropagation(); if (confirm(`「${p.name}」を削除しますか？`)) onDelete(p.id); }}
                      className="text-gray-400 hover:text-red-500 p-1"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">新規プロジェクト作成</h2>

            <div className="mb-4">
              <label className="text-sm font-medium text-gray-700 block mb-1">見積もり手法</label>
              <div className="flex gap-3">
                {([['workload', '工数法', '人日・時間で見積もる'], ['fp', 'FP法', 'ファンクションポイントで見積もる']] as const).map(([val, label, desc]) => (
                  <button
                    key={val}
                    onClick={() => setForm((f) => ({ ...f, type: val }))}
                    className={`flex-1 p-3 rounded-xl border-2 text-left transition-colors ${form.type === val ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:border-gray-300'}`}
                  >
                    <div className="font-medium text-sm text-gray-900">{label}</div>
                    <div className="text-xs text-gray-500 mt-0.5">{desc}</div>
                  </button>
                ))}
              </div>
            </div>

            <div className="mb-4">
              <label className="text-sm font-medium text-gray-700 block mb-1">プロジェクト名 <span className="text-red-500">*</span></label>
              <input
                autoFocus
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="例: ECサイトリニューアル"
              />
            </div>

            <div className="mb-6">
              <label className="text-sm font-medium text-gray-700 block mb-1">説明（任意）</label>
              <textarea
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                rows={2}
                placeholder="プロジェクトの概要"
              />
            </div>

            <div className="flex gap-3 justify-end">
              <button onClick={() => setShowModal(false)} className="px-4 py-2 text-sm text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50">
                キャンセル
              </button>
              <button
                onClick={handleCreate}
                disabled={!form.name.trim()}
                className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed font-medium"
              >
                作成
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
