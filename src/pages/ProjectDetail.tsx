import { useState } from 'react';
import { Pencil, Check, X } from 'lucide-react';
import type { Project, Task, FPItem } from '../types';
import WorkloadView from '../components/workload/WorkloadView';
import FPView from '../components/fp/FPView';
import ExportMenu from '../components/common/ExportMenu';

type StoreActions = {
  updateProject: (id: string, patch: Partial<Project>) => void;
  addFeature: (projectId: string, name: string) => void;
  updateFeature: (projectId: string, featureId: string, name: string) => void;
  deleteFeature: (projectId: string, featureId: string) => void;
  addTask: (projectId: string, featureId: string, task: Omit<Task, 'id'>) => void;
  updateTask: (projectId: string, featureId: string, taskId: string, patch: Partial<Task>) => void;
  deleteTask: (projectId: string, featureId: string, taskId: string) => void;
  setHourlyRates: (projectId: string, rates: Record<string, number>) => void;
  addFPItem: (projectId: string, item: Omit<FPItem, 'id'>) => void;
  updateFPItem: (projectId: string, itemId: string, patch: Partial<FPItem>) => void;
  deleteFPItem: (projectId: string, itemId: string) => void;
};

type Props = { project: Project } & StoreActions;

export default function ProjectDetail({ project, updateProject, addFeature, updateFeature, deleteFeature, addTask, updateTask, deleteTask, setHourlyRates, addFPItem, updateFPItem, deleteFPItem }: Props) {
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(project.name);

  function saveName() {
    if (nameDraft.trim()) updateProject(project.id, { name: nameDraft.trim() } as Partial<Project>);
    setEditingName(false);
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-6 py-6">
        <div className="flex items-start justify-between mb-6">
          <div>
            {editingName ? (
              <div className="flex items-center gap-2">
                <input
                  autoFocus
                  value={nameDraft}
                  onChange={(e) => setNameDraft(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') saveName(); if (e.key === 'Escape') setEditingName(false); }}
                  className="text-xl font-bold border-b-2 border-blue-500 bg-transparent focus:outline-none"
                />
                <button onClick={saveName} className="p-1 text-green-600 hover:bg-green-100 rounded"><Check size={16} /></button>
                <button onClick={() => setEditingName(false)} className="p-1 text-gray-500 hover:bg-gray-100 rounded"><X size={16} /></button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold text-gray-900">{project.name}</h1>
                <button onClick={() => setEditingName(true)} className="text-gray-400 hover:text-blue-500 p-1"><Pencil size={14} /></button>
              </div>
            )}
            {project.description && <p className="text-sm text-gray-500 mt-1">{project.description}</p>}
          </div>
          <ExportMenu project={project} />
        </div>

        {project.type === 'workload' ? (
          <WorkloadView
            project={project}
            onAddFeature={(name) => addFeature(project.id, name)}
            onUpdateFeature={(fid, name) => updateFeature(project.id, fid, name)}
            onDeleteFeature={(fid) => deleteFeature(project.id, fid)}
            onAddTask={(fid, task) => addTask(project.id, fid, task)}
            onUpdateTask={(fid, tid, patch) => updateTask(project.id, fid, tid, patch)}
            onDeleteTask={(fid, tid) => deleteTask(project.id, fid, tid)}
            onSetHourlyRates={(rates) => setHourlyRates(project.id, rates)}
          />
        ) : (
          <FPView
            project={project}
            onAddItem={(item) => addFPItem(project.id, item)}
            onUpdateItem={(iid, patch) => updateFPItem(project.id, iid, patch)}
            onDeleteItem={(iid) => deleteFPItem(project.id, iid)}
            onUpdateProject={(patch) => updateProject(project.id, patch as Partial<Project>)}
          />
        )}
      </div>
    </div>
  );
}
