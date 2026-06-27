import { useState, useEffect, useCallback } from 'react';
import type { Project, WorkloadProject, FPProject, Feature, Task, FPItem, PhaseName } from '../types';
import { DEFAULT_FP_WEIGHTS } from '../utils/fpCalculator';
import { PHASE_NAMES } from '../utils/ipaData';

const DEFAULT_PHASE_RATES: Record<PhaseName, number> =
  Object.fromEntries(PHASE_NAMES.map((p) => [p, 0])) as Record<PhaseName, number>;

const STORAGE_KEY = 'estimation-tool-projects';

function migrateProject(p: Project): Project {
  if (p.type === 'fp') {
    const fp = p as FPProject;
    return {
      ...fp,
      fpWeights: fp.fpWeights ?? DEFAULT_FP_WEIGHTS,
      devPattern: fp.devPattern ?? '新規開発',
      statType: fp.statType ?? '中央',
      phaseRates: fp.phaseRates ?? { ...DEFAULT_PHASE_RATES },
      managementRatio: fp.managementRatio ?? 10,
      managementHourlyRate: fp.managementHourlyRate ?? 0,
    } as FPProject;
  }
  return p;
}

function loadFromStorage(): Project[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const data: Project[] = raw ? JSON.parse(raw) : [];
    return data.map(migrateProject);
  } catch {
    return [];
  }
}

function saveToStorage(projects: Project[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
}

function uid() {
  return Math.random().toString(36).slice(2, 10);
}

export function useProjects() {
  const [projects, setProjects] = useState<Project[]>(loadFromStorage);

  useEffect(() => {
    saveToStorage(projects);
  }, [projects]);

  const addProject = useCallback((type: 'workload' | 'fp', name: string, description: string) => {
    const base = { id: uid(), name, description, createdAt: new Date().toISOString() };
    const project: Project =
      type === 'workload'
        ? { ...base, type: 'workload', hourlyRates: {}, features: [] }
        : { ...base, type: 'fp', productivityFactor: 10, hourlyRate: 5000, fpWeights: DEFAULT_FP_WEIGHTS, devPattern: '新規開発', statType: '中央', phaseRates: { ...DEFAULT_PHASE_RATES }, managementRatio: 10, managementHourlyRate: 0, items: [] };
    setProjects((prev) => [...prev, project]);
    return project.id;
  }, []);

  const deleteProject = useCallback((id: string) => {
    setProjects((prev) => prev.filter((p) => p.id !== id));
  }, []);

  const updateProject = useCallback((id: string, patch: Partial<Project>) => {
    setProjects((prev) =>
      prev.map((p) => (p.id === id ? ({ ...p, ...patch } as Project) : p))
    );
  }, []);

  // --- Workload helpers ---
  const addFeature = useCallback((projectId: string, name: string) => {
    setProjects((prev) =>
      prev.map((p) => {
        if (p.id !== projectId || p.type !== 'workload') return p;
        const feature: Feature = { id: uid(), name, tasks: [] };
        return { ...p, features: [...p.features, feature] } as WorkloadProject;
      })
    );
  }, []);

  const updateFeature = useCallback((projectId: string, featureId: string, name: string) => {
    setProjects((prev) =>
      prev.map((p) => {
        if (p.id !== projectId || p.type !== 'workload') return p;
        return {
          ...p,
          features: p.features.map((f) => (f.id === featureId ? { ...f, name } : f)),
        } as WorkloadProject;
      })
    );
  }, []);

  const deleteFeature = useCallback((projectId: string, featureId: string) => {
    setProjects((prev) =>
      prev.map((p) => {
        if (p.id !== projectId || p.type !== 'workload') return p;
        return { ...p, features: p.features.filter((f) => f.id !== featureId) } as WorkloadProject;
      })
    );
  }, []);

  const addTask = useCallback((projectId: string, featureId: string, task: Omit<Task, 'id'>) => {
    setProjects((prev) =>
      prev.map((p) => {
        if (p.id !== projectId || p.type !== 'workload') return p;
        return {
          ...p,
          features: p.features.map((f) =>
            f.id === featureId ? { ...f, tasks: [...f.tasks, { ...task, id: uid() }] } : f
          ),
        } as WorkloadProject;
      })
    );
  }, []);

  const updateTask = useCallback(
    (projectId: string, featureId: string, taskId: string, patch: Partial<Task>) => {
      setProjects((prev) =>
        prev.map((p) => {
          if (p.id !== projectId || p.type !== 'workload') return p;
          return {
            ...p,
            features: p.features.map((f) =>
              f.id === featureId
                ? { ...f, tasks: f.tasks.map((t) => (t.id === taskId ? { ...t, ...patch } : t)) }
                : f
            ),
          } as WorkloadProject;
        })
      );
    },
    []
  );

  const deleteTask = useCallback((projectId: string, featureId: string, taskId: string) => {
    setProjects((prev) =>
      prev.map((p) => {
        if (p.id !== projectId || p.type !== 'workload') return p;
        return {
          ...p,
          features: p.features.map((f) =>
            f.id === featureId ? { ...f, tasks: f.tasks.filter((t) => t.id !== taskId) } : f
          ),
        } as WorkloadProject;
      })
    );
  }, []);

  const setHourlyRates = useCallback((projectId: string, rates: Record<string, number>) => {
    setProjects((prev) =>
      prev.map((p) =>
        p.id === projectId && p.type === 'workload'
          ? ({ ...p, hourlyRates: rates } as WorkloadProject)
          : p
      )
    );
  }, []);

  // --- FP helpers ---
  const addFPItem = useCallback((projectId: string, item: Omit<FPItem, 'id'>) => {
    setProjects((prev) =>
      prev.map((p) => {
        if (p.id !== projectId || p.type !== 'fp') return p;
        return { ...p, items: [...p.items, { ...item, id: uid() }] } as FPProject;
      })
    );
  }, []);

  const updateFPItem = useCallback((projectId: string, itemId: string, patch: Partial<FPItem>) => {
    setProjects((prev) =>
      prev.map((p) => {
        if (p.id !== projectId || p.type !== 'fp') return p;
        return {
          ...p,
          items: p.items.map((i) => (i.id === itemId ? { ...i, ...patch } : i)),
        } as FPProject;
      })
    );
  }, []);

  const deleteFPItem = useCallback((projectId: string, itemId: string) => {
    setProjects((prev) =>
      prev.map((p) => {
        if (p.id !== projectId || p.type !== 'fp') return p;
        return { ...p, items: p.items.filter((i) => i.id !== itemId) } as FPProject;
      })
    );
  }, []);

  const importProjects = useCallback((imported: Project[]) => {
    setProjects((prev) => {
      const existingIds = new Set(prev.map((p) => p.id));
      const newOnes = imported.filter((p) => !existingIds.has(p.id)).map(migrateProject);
      return [...prev, ...newOnes];
    });
  }, []);

  return {
    projects,
    addProject,
    deleteProject,
    updateProject,
    addFeature,
    updateFeature,
    deleteFeature,
    addTask,
    updateTask,
    deleteTask,
    setHourlyRates,
    addFPItem,
    updateFPItem,
    deleteFPItem,
    importProjects,
  };
}
