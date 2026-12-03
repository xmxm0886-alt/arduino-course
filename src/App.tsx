import { useEffect, useMemo } from 'react';
import { isEmbed } from './app/embed';
import { HomeScreen } from './screens/home/HomeScreen';
import { routeHash, useRoute, type Route } from './app/route';
import { COMPONENTS } from './content/components';
import { projectById } from './content/projects';
import { BuildScreen } from './screens/build/BuildScreen';
import { ComponentScreen, ComponentsScreen } from './screens/components/ComponentsScreen';
import { ExplorerScreen } from './screens/explorer/ExplorerScreen';
import type { Screen } from './screens/explorer/NavBar';
import { ShowcaseScreen } from './screens/showcase/ShowcaseScreen';
import { ProjectsScreen } from './screens/projects/ProjectsScreen';
import { projectStore, useBuildStore } from './state/buildStore';
import { applyTestParams } from './testMode';

applyTestParams();

const PAGE_OF: Record<Screen, Route> = { home: { page: 'home' }, projects: { page: 'projects' }, components: { page: 'components' }, build: { page: 'build' }, showcase: { page: 'showcase' } };

// The pages, chosen by the address: #/ (Home) · #/projects (all projects) · #/projects/<id> (course experiment detail)
// · #/projects/<id>/build (its Build page) · #/components · #/components/<type> · #/build
export default function App() {
  const [route, go] = useRoute();
  useEffect(() => {
    const stopWheelZoom = (event: WheelEvent) => {
      if (event.ctrlKey || event.metaKey) event.preventDefault();
    };
    const stopKeyboardZoom = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && ['+', '=', '-', '0'].includes(event.key)) event.preventDefault();
    };
    window.addEventListener('wheel', stopWheelZoom, { passive: false, capture: true });
    window.addEventListener('keydown', stopKeyboardZoom);
    return () => {
      window.removeEventListener('wheel', stopWheelZoom, true);
      window.removeEventListener('keydown', stopKeyboardZoom);
    };
  }, []);
  const nav = (s: Screen) => go(PAGE_OF[s]);
  const projectId = route.page === 'project' || route.page === 'project-build' ? route.id : undefined;
  const project = projectId ? projectById(projectId) : undefined;
  const store = useMemo(() => (project ? projectStore(project.id, project.build) : undefined), [project]);
  const unknownProject = projectId !== undefined && !project;
  const unknownPart = route.page === 'component' && !(route.type in COMPONENTS);
  useEffect(() => {
    if (unknownProject) history.replaceState(null, '', routeHash({ page: 'projects' }));
    else if (unknownPart) history.replaceState(null, '', routeHash({ page: 'components' }));
  }, [unknownProject, unknownPart]);
  const openProject = (id: string) => go({ page: 'project', id });
  const list = <ProjectsScreen onNavigate={nav} onOpen={openProject} />;
  switch (route.page) {
    case 'projects': return list;
    case 'showcase': return <ShowcaseScreen onNavigate={nav} />;
    case 'project':
      if (!project) return list;
      return <ExplorerScreen onNavigate={nav} projectId={project.id} onBackToCourses={() => nav('projects')} onEditProject={(id) => go({ page: 'project-build', id })} />;
    case 'project-build':
      if (!project || !store) return list;
      return <BuildScreen key={project.id} onNavigate={nav} store={store} project={project} />;
    case 'components': return <ComponentsScreen onNavigate={nav} onOpen={(type) => go({ page: 'component', type })} />;
    case 'component':
      if (unknownPart) return <ComponentsScreen onNavigate={nav} onOpen={(type) => go({ page: 'component', type })} />;
      return <ComponentScreen key={route.type} type={route.type} onNavigate={nav} onOpen={openProject} onUse={(part) => {
        const state = useBuildStore.getState();
        const id = part ? state.addPart(part) : null;
        if (id) state.select(id);
        nav('build');
      }} />;
    case 'build': return <BuildScreen key="free" onNavigate={nav} />;
    default: return isEmbed() ? <ExplorerScreen /> : <HomeScreen onNavigate={nav} onOpenExperiment={() => openProject('blink')} />;
  }
}
