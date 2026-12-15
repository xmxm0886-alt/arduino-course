import { anyCurrent } from '../../circuit/evaluate';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { PROJECT_INFO } from '../../content/en/projects';
import { projectById } from '../../content/projects';
import { SOUND_LIGHT, SOUND_LIGHT_SENSOR_ID } from '../../content/projects/soundLight';
import { buildProjectInfo } from '../../content/projectInfo';
import { t, type StringKey } from '../../i18n/en';
import { BuzzerSound } from '../../sim/buzzerSound';
import { SimClock } from '../../sim/SimClock';
import { BuildStoreContext } from '../../state/buildContext';
import { projectStore, useBuildStore } from '../../state/buildStore';
import { useInspectStore } from '../../state/inspectStore';
import { HOME_CODE_KEY, useWorkbenchStore } from '../../state/workbenchStore';
import { isTestMode } from '../../three/shared/motion';
import { Inspectable } from '../../three/inspect/Inspectable';
import { kindOf } from '../../three/inspect/partCatalog';
import { PartTooltip } from '../../three/inspect/PartTooltip';
import { cardOf } from '../../three/inspect/projectParts';
import { BlinkCircuit } from '../../three/scenes/BlinkCircuit';
import { ProjectCircuit } from '../../three/scenes/ProjectCircuit';
import { GlGuardCard, useContextGuard } from '../../three/workbench/ContextGuard';
import { GlErrorBoundary } from '../../three/workbench/GlErrorBoundary';
import { Workbench } from '../../three/workbench/Workbench';
import { CalloutLayer, CalloutProjector, createCalloutBridge } from '../../ui/callouts/CalloutLayer';
import { HOTSPOTS, hotName, hotText } from '../../ui/callouts/hotspots';
import { projectHotspots } from '../../ui/callouts/projectHotspots';
import { BurnCard } from '../build/BurnCard';
import { CodeCard } from './CodeCard';
import { SoundLightControls } from './SoundLightControls';
import type { Panel } from './ExpandButton';
import { StatusPill, ViewerToolbar } from './Dock';
import { EmbedBar } from './EmbedBar';
import { isEmbed } from '../../app/embed';
import { storage } from '../../lib/storage';
import { InfoCard } from './InfoSheet';
import type { Screen } from './NavBar';
import { FpsProbe, Header, SHOW_FPS } from './TopBar';
import './explorer.css';
import './layout.css';

// The first two projects are Home's own views: the board by itself, and the Blink circuit.
const HOME_VIEW = { board: 'board', blink: 'circuit' } as const;

type Props = {
  onNavigate?(s: Screen): void;
  projectId?: string;               // the project the address asks for (#/projects/<id>)
  onBackToCourses?(): void;
  onEditProject?(id: string): void; // the project's own Build page, to change its parts and wires
};

// Course detail with its 3D circuit, explanation and code editor.
export function ExplorerScreen({ onNavigate, projectId, onBackToCourses, onEditProject }: Props = {}) {
  const view = useWorkbenchStore((s) => s.view);
  const setView = useWorkbenchStore((s) => s.setView);
  const pinHigh = useWorkbenchStore((s) => s.pinHigh);
  const showCurrent = useWorkbenchStore((s) => s.showCurrent);
  const bootLed = useWorkbenchStore((s) => s.bootLed);
  const rxLed = useWorkbenchStore((s) => s.rxLed);
  const txLed = useWorkbenchStore((s) => s.txLed);
  const labels = useWorkbenchStore((s) => s.labels);
  const running = useWorkbenchStore((s) => s.running);
  const circuitState = useWorkbenchStore((s) => s.circuitState);
  const selectedPart = useInspectStore((s) => s.selected);
  const selectPart = useInspectStore((s) => s.select);
  const [callout, setCallout] = useState<string | null>(null);
  const [panel, setPanel] = useState<Panel>(null); // the side panel given extra room, if any
  const bridge = useMemo(createCalloutBridge, []);
  const guard = useContextGuard();

  // which project is open, and whether it is one of Home's own views or a circuit of its own
  const project = projectId ? projectById(projectId) : undefined;
  const homeView = project ? HOME_VIEW[project.id as keyof typeof HOME_VIEW] : undefined;
  const generic = project && !homeView ? project : undefined;
  const store = generic ? projectStore(generic.id, generic.build) : useBuildStore; // (the free build when none: never shown)
  const parts = store((s) => s.parts);
  const wires = store((s) => s.wires);
  const inputs = store((s) => s.inputs);
  const burns = store((s) => s.burns);
  const setBurns = store((s) => s.setBurns);
  const setInput = store((s) => s.setInput);
  const setSoundSignal = useCallback((high: boolean) => setInput(SOUND_LIGHT_SENSOR_ID, 'soundLevel', high ? 100 : 0), [setInput]);
  const hasSoundControls = generic?.id === SOUND_LIGHT.id && !isEmbed();
  const circuit = useMemo(() => ({ parts, wires }), [parts, wires]);
  const projectView = generic?.build.parts.some((p) => 'x' in p.at) ? 'bench' : 'circuit';

  // opening a project: its view and its camera (a circuit of its own, or the board / Blink views)
  useEffect(() => {
    if (homeView) setView(homeView);
    else if (generic) setView(projectView);
  }, [project?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (generic || isEmbed()) return;
    return useWorkbenchStore.subscribe((state, previous) => {
      if (state.code !== previous.code) storage.set(HOME_CODE_KEY, state.code);
    });
  }, [generic]);

  // while a project's own circuit is open, the editor holds its sketch (and the Run button runs it on this circuit)
  useEffect(() => {
    if (!generic) return;
    const wb = useWorkbenchStore.getState();
    const home = { code: wb.code, program: wb.program, diagnostics: wb.diagnostics, showCurrent: wb.showCurrent };
    wb.setRunning(false);
    useWorkbenchStore.setState({ diagnostics: [], showCurrent: false });
    wb.setCode(store.getState().code);
    const unsub = useWorkbenchStore.subscribe((s) => { if (s.code !== store.getState().code) store.getState().setCode(s.code); });
    return () => {
      unsub();
      const w = useWorkbenchStore.getState();
      w.setRunning(false);
      useWorkbenchStore.setState({ code: home.code, program: home.program, diagnostics: home.diagnostics, showCurrent: home.showCurrent, circuitState: null });
      if (w.view === 'bench') w.setView('circuit');
    };
  }, [generic?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setCallout(null); }, [project?.id]);
  useEffect(() => { // tests read and change the open project's build like a learner would
    if (generic && isTestMode()) (window.__rq ??= { debug: {} }).debug.build = () => store.getState();
  }, [generic?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const hotspots = useMemo(() => (generic ? projectHotspots(generic, projectView) : HOTSPOTS), [generic, projectView]);
  const info = useMemo(() => (generic ? buildProjectInfo(generic) : PROJECT_INFO[view === 'board' ? 'board' : 'circuit']), [generic, view]);

  const focus = useMemo(() => {
    const kind = selectedPart ? kindOf(selectedPart) : null;
    if (kind) return { title: t(`part.${kind}.name` as StringKey), text: t(`part.${kind}.text` as StringKey) };
    const card = selectedPart ? cardOf(selectedPart) : null;
    if (card) return { title: card.name, text: card.text };
    const h = hotspots.find((x) => x.id === callout);
    return h ? { title: hotName(h), text: hotText(h) } : null;
  }, [selectedPart, callout, hotspots]);

  const clearAll = () => { setCallout(null); selectPart(null); };
  const [confirmReset, setConfirmReset] = useState(false);
  const resetProject = () => {
    if (!generic) return;
    const wb = useWorkbenchStore.getState();
    wb.setRunning(false);
    for (const id of new Set(store.getState().burns.map((b) => (b.id.startsWith('uno') ? 'uno' : b.id)))) wb.replacePart(id);
    store.getState().restart(generic.build);
    wb.setCode(generic.build.code);
    setConfirmReset(false);
  };

  return (
    <main className="app layout lesson-layout" data-testid="explorer-screen">
      <Header current="projects" onNavigate={onNavigate} />
      <nav className="mobile-lab-jumps" aria-label="实验操作快捷入口">
        <button type="button" onClick={() => { setPanel(null); document.getElementById('lab-viewer')?.scrollIntoView({ block: 'start' }); }}>3D 电路</button>
        <button type="button" onClick={() => { setPanel(null); document.getElementById('lab-info')?.scrollIntoView({ block: 'start' }); }}>实验说明</button>
        <button type="button" onClick={() => { setPanel(null); document.querySelector('[data-testid="code-card"]')?.scrollIntoView({ block: 'start' }); }}>代码与积木</button>
      </nav>
      <section className="viewer" id="lab-viewer" data-testid="viewer" aria-label={t('viewer.toolbar')}>
        <GlErrorBoundary onReload={guard.reload}>
          <Workbench key={guard.canvasKey} onCanvas={guard.onCanvas} onBackgroundTap={clearAll}>
            {generic ? <SimClock circuit={circuit} inputs={inputs} burns={burns} onBurns={setBurns} /> : <SimClock />}
            <Inspectable onEmptyTap={clearAll}>
              {generic ? (
                <ProjectCircuit key={generic.id} parts={parts} wires={wires} inputs={inputs} partStates={circuitState?.parts ?? {}} burns={burns}
                  wireVolts={labels && running ? circuitState?.wireVolts : undefined} flow={{ active: showCurrent && !!circuitState && anyCurrent(circuitState.parts), volts: circuitState?.wireVolts ?? {} }}
                  pin13={pinHigh} rx={rxLed} tx={txLed} onInput={setInput} />
              ) : (
                <BlinkCircuit pinHigh={pinHigh} bootLed={bootLed} rx={rxLed} tx={txLed} showCircuit={view === 'circuit'} showCurrent={showCurrent} />
              )}
            </Inspectable>
            <CalloutProjector hotspots={hotspots} bridge={bridge} />
            {SHOW_FPS && <FpsProbe />}
          </Workbench>
        </GlErrorBoundary>
        <div className="overlay">
          <CalloutLayer key={generic?.id ?? 'home'} hotspots={hotspots} bridge={bridge} selected={callout}
            onSelect={(id) => { selectPart(null); setCallout(id === callout ? null : id); }} />
          <PartTooltip />
        </div>
        <StatusPill pin13={!generic} />
        {hasSoundControls && <SoundLightControls setSignal={setSoundSignal} />}
        <ViewerToolbar parts={generic ? parts : undefined} home={!generic} />
        {isEmbed() && <EmbedBar projectId={projectId} />}
        {generic && <BuzzerSound />}
        <GlGuardCard state={guard.state} onReload={guard.reload} />
      </section>
      <div className="side" id="lab-info" data-expand={panel ?? undefined}>
        {generic && <BuildStoreContext.Provider value={store}><BurnCard /></BuildStoreContext.Provider>}
        <InfoCard info={info} infoKey={generic?.id ?? view} focus={focus} expanded={panel === 'info'} onExpand={() => setPanel(panel === 'info' ? null : 'info')}
          onBackToCourses={onBackToCourses}
          footer={project && (
            <>
              {onNavigate && <button type="button" onClick={() => onNavigate('build')}>{t('project.edit')}</button>}
              {onEditProject && <button type="button" onClick={() => onEditProject(project.id)}>编辑实验电路</button>}
              {generic && (confirmReset
                ? <><button type="button" onClick={resetProject}>{t('project.resetYes')}</button><button type="button" onClick={() => setConfirmReset(false)}>{t('project.resetNo')}</button></>
                : <button type="button" onClick={() => setConfirmReset(true)}>{t('project.reset')}</button>)}
            </>
          )} />
        <CodeCard panel={panel} onPanel={setPanel} showRun={!hasSoundControls} />
      </div>
    </main>
  );
}
