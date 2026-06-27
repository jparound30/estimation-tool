import { useState } from 'react';
import { useProjects } from './store/useProjects';
import Header from './components/common/Header';
import ProjectList from './pages/ProjectList';
import ProjectDetail from './pages/ProjectDetail';

export default function App() {
  const [currentProjectId, setCurrentProjectId] = useState<string | null>(null);
  const store = useProjects();

  const currentProject = currentProjectId ? store.projects.find((p) => p.id === currentProjectId) : null;

  return (
    <div className="min-h-screen bg-gray-50">
      <Header
        onBack={currentProject ? () => setCurrentProjectId(null) : undefined}
        title={currentProject?.name}
      />
      {currentProject ? (
        <ProjectDetail
          project={currentProject}
          updateProject={store.updateProject}
          addFeature={store.addFeature}
          updateFeature={store.updateFeature}
          deleteFeature={store.deleteFeature}
          addTask={store.addTask}
          updateTask={store.updateTask}
          deleteTask={store.deleteTask}
          setHourlyRates={store.setHourlyRates}
          addFPItem={store.addFPItem}
          updateFPItem={store.updateFPItem}
          deleteFPItem={store.deleteFPItem}
        />
      ) : (
        <ProjectList
          projects={store.projects}
          onOpen={setCurrentProjectId}
          onAdd={(type, name, desc) => {
            const id = store.addProject(type, name, desc);
            setCurrentProjectId(id);
          }}
          onDelete={store.deleteProject}
          onImport={store.importProjects}
        />
      )}
    </div>
  );
}
