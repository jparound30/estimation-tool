import { useState } from 'react';
import { Plus, Settings } from 'lucide-react';
import type { WorkloadProject, Task } from '../../types';
import FeatureSection from './FeatureSection';
import WorkloadSummary from './WorkloadSummary';

type Props = {
  project: WorkloadProject;
  onAddFeature: (name: string) => void;
  onUpdateFeature: (featureId: string, name: string) => void;
  onDeleteFeature: (featureId: string) => void;
  onAddTask: (featureId: string, task: Omit<Task, 'id'>) => void;
  onUpdateTask: (featureId: string, taskId: string, patch: Partial<Task>) => void;
  onDeleteTask: (featureId: string, taskId: string) => void;
  onSetHourlyRates: (rates: Record<string, number>) => void;
};

export default function WorkloadView({
  project, onAddFeature, onUpdateFeature, onDeleteFeature, onAddTask, onUpdateTask, onDeleteTask, onSetHourlyRates,
}: Props) {
  const [addingFeature, setAddingFeature] = useState(false);
  const [featureName, setFeatureName] = useState('');
  const [showRates, setShowRates] = useState(false);
  const [ratesDraft, setRatesDraft] = useState<Record<string, number>>(project.hourlyRates);

  const allRoles = Array.from(new Set(project.features.flatMap((f) => f.tasks.map((t) => t.role)).filter(Boolean)));

  function submitFeature() {
    if (!featureName.trim()) return;
    onAddFeature(featureName.trim());
    setFeatureName('');
    setAddingFeature(false);
  }

  function saveRates() {
    onSetHourlyRates(ratesDraft);
    setShowRates(false);
  }

  return (
    <div className="flex gap-6">
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-semibold text-gray-800">機能 / フェーズ</h2>
          <div className="flex gap-2">
            <button
              onClick={() => { setRatesDraft(project.hourlyRates); setShowRates(true); }}
              className="flex items-center gap-1 px-3 py-1.5 text-sm border border-gray-300 rounded-lg bg-white hover:bg-gray-50 text-gray-700"
            >
              <Settings size={14} />
              単価設定
            </button>
            <button
              onClick={() => setAddingFeature(true)}
              className="flex items-center gap-1 px-3 py-1.5 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              <Plus size={14} />
              機能を追加
            </button>
          </div>
        </div>

        {addingFeature && (
          <div className="flex gap-2 mb-3">
            <input
              autoFocus
              value={featureName}
              onChange={(e) => setFeatureName(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') submitFeature(); if (e.key === 'Escape') setAddingFeature(false); }}
              className="flex-1 border border-blue-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="機能名・フェーズ名（例: ログイン機能）"
            />
            <button onClick={submitFeature} className="px-3 py-2 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700">追加</button>
            <button onClick={() => setAddingFeature(false)} className="px-3 py-2 border border-gray-300 text-sm rounded-lg hover:bg-gray-50">キャンセル</button>
          </div>
        )}

        {project.features.length === 0 ? (
          <div className="text-center py-16 text-gray-400 border-2 border-dashed border-gray-200 rounded-xl">
            <p>機能・フェーズがまだありません</p>
            <p className="text-sm mt-1">「機能を追加」ボタンで作成してください</p>
          </div>
        ) : (
          project.features.map((f) => (
            <FeatureSection
              key={f.id}
              feature={f}
              hourlyRates={project.hourlyRates}
              onUpdateFeature={(name) => onUpdateFeature(f.id, name)}
              onDeleteFeature={() => onDeleteFeature(f.id)}
              onAddTask={(task) => onAddTask(f.id, task)}
              onUpdateTask={(taskId, patch) => onUpdateTask(f.id, taskId, patch)}
              onDeleteTask={(taskId) => onDeleteTask(f.id, taskId)}
            />
          ))
        )}
      </div>

      <div className="w-80 shrink-0">
        <WorkloadSummary project={project} />
      </div>

      {showRates && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-1">役割別単価設定</h3>
            <p className="text-sm text-gray-500 mb-4">時間単価を円で入力してください</p>
            {allRoles.length === 0 ? (
              <p className="text-sm text-gray-400 text-center py-4">タスクに役割を設定すると単価を入力できます</p>
            ) : (
              <div className="space-y-3 mb-4">
                {allRoles.map((role) => (
                  <div key={role} className="flex items-center gap-3">
                    <label className="text-sm font-medium text-gray-700 w-24">{role}</label>
                    <div className="flex items-center gap-1 flex-1">
                      <span className="text-gray-500 text-sm">¥</span>
                      <input
                        type="number"
                        min={0}
                        value={ratesDraft[role] ?? ''}
                        onChange={(e) => setRatesDraft((d) => ({ ...d, [role]: parseInt(e.target.value) || 0 }))}
                        className="flex-1 border border-gray-300 rounded px-2 py-1.5 text-sm text-right focus:outline-none focus:ring-1 focus:ring-blue-500"
                        placeholder="0"
                      />
                      <span className="text-gray-500 text-sm">/時</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
            <div className="flex gap-3 justify-end">
              <button onClick={() => setShowRates(false)} className="px-4 py-2 text-sm text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50">キャンセル</button>
              <button onClick={saveRates} className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700">保存</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
