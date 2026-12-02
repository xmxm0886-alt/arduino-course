import { PART_CATEGORIES } from '../../content/partCatalog';
import { anyCurrent } from '../../circuit/evaluate';
import { useEffect, useMemo, useRef, useState } from 'react';
import { BB_HOLES, UNO_PINS } from '../../circuit/board';
import { pinLabel } from '../../circuit/pointLabel';
import { componentThumb } from '../../content/projects/thumbs';
import { PART_DEFS, partPoints } from '../../circuit/parts';
import type { PartInstance, PartType } from '../../circuit/types';
import { t, type StringKey } from '../../i18n/en';
import { BuzzerSound } from '../../sim/buzzerSound';
import { SimClock } from '../../sim/SimClock';
import { BuildStoreContext, useBuild, useBuildApi } from '../../state/buildContext';
import { useBuildStore, type BuildStore } from '../../state/buildStore';
import { useWorkbenchStore } from '../../state/workbenchStore';
import { isTestMode } from '../../three/shared/motion';
import { BuildScene } from '../../three/build/BuildScene';
import { PlacementProjection, type PlacementProjectionFn } from '../../three/build/PlacementProjection';
import { WireDragger } from '../../three/build/WireDragger';
import { DRAG_SLOP_PX } from '../../three/build/moveDrag';
import { GlErrorBoundary } from '../../three/workbench/GlErrorBoundary';
import { GlGuardCard, useContextGuard } from '../../three/workbench/ContextGuard';
import { Workbench } from '../../three/workbench/Workbench';
import { CodeCard } from '../explorer/CodeCard';
import { StatusPill, ViewerToolbar } from '../explorer/Dock';
import type { Panel } from '../explorer/ExpandButton';
import { NavBar, type Screen } from '../explorer/NavBar';
import { Header } from '../explorer/TopBar';
import '../explorer/explorer.css';
import '../explorer/layout.css';
import type { Project } from '../../content/projects';
import { BurnCard, WiringWarnings } from './BurnCard';
import { ProjectAbout } from './ProjectAbout';
import { PartWindow } from './PartWindow';
import { WiringTable } from './WiringTable';
import './build.css';

type Tab = 'about' | 'parts' | 'wiring' | 'code';
// the parts library, in the order a beginner meets them
const CATEGORIES = PART_CATEGORIES;
// where a part is, in words: its first leg's hole, or "On the bench"
const placeLabel = (p: PartInstance) => ('x' in p.at ? t('build.onBench') : `${p.at.col}${p.at.row}${p.at.board && p.at.board !== 'bb' ? ` · 面包板 ${p.at.board.slice(10)}` : ''}`);
const partName = (type: PartType) => t(`build.part.${type}` as StringKey);
const fill = (s: string, name: string) => s.replace('{name}', name);
const label = (id: string, type: PartType) => `${partName(type)} ${id.slice(type.length)}`;

// Build: the learner's own circuit (or a project's own copy, given its store). Same frame as Home — the 3D bench on
// the left, Parts · Wiring · Code on the right.
// With a project: its own copy of the project's build, and an About tab first.
export function BuildScreen({ onNavigate, store = useBuildStore, project }: { onNavigate(s: Screen): void; store?: BuildStore; project?: Project }) {
  return <BuildStoreContext.Provider value={store}><Workspace onNavigate={onNavigate} project={project} /></BuildStoreContext.Provider>;
}

function Workspace({ onNavigate, project }: { onNavigate(s: Screen): void; project?: Project }) {
  const api = useBuildApi();
  const parts = useBuild((s) => s.parts);
  const wires = useBuild((s) => s.wires);
  const inputs = useBuild((s) => s.inputs);
  const select = useBuild((s) => s.select);
  const dragPart = useBuild((s) => s.dragPart);
  const selected = useBuild((s) => s.selected);
  const setInput = useBuild((s) => s.setInput);
  const addWire = useBuild((s) => s.addWire);
  const burns = useBuild((s) => s.burns);
  const setBurns = useBuild((s) => s.setBurns);
  const message = useBuild((s) => s.message);
  const canUndo = useBuild((s) => s.past.length > 0);
  const canRedo = useBuild((s) => s.future.length > 0);
  const circuitState = useWorkbenchStore((s) => s.circuitState);
  const pinHigh = useWorkbenchStore((s) => s.pinHigh);
  const labels = useWorkbenchStore((s) => s.labels);
  const showCurrent = useWorkbenchStore((s) => s.showCurrent);
  const running = useWorkbenchStore((s) => s.running);
  const rxLed = useWorkbenchStore((s) => s.rxLed);
  const txLed = useWorkbenchStore((s) => s.txLed);
  const [tab, setTab] = useState<Tab>(project ? 'about' : 'parts');
  const tabs: Tab[] = project ? ['about', 'parts', 'wiring', 'code'] : ['parts', 'wiring', 'code'];
  const [panel, setPanel] = useState<Panel>(null);
  const [movingId, setMovingId] = useState<string | null>(null);
  const [placementError, setPlacementError] = useState(false);
  const placementPress = useRef<{ x: number; y: number } | null>(null);
  const projectPlacement = useRef<PlacementProjectionFn | null>(null);
  const movingPart = movingId && movingId === selected ? parts.find(part => part.id === movingId) : undefined;
  const cancelPlacement = () => { setMovingId(null); setPlacementError(false); };
  const placePart = (clientX: number, clientY: number) => {
    if (!movingPart) return;
    const position = projectPlacement.current?.(clientX, clientY);
    if (position && api.getState().movePart(movingPart.id, position)) cancelPlacement();
    else setPlacementError(true);
  };
  useEffect(() => {
    if (movingId && !movingPart) setMovingId(null);
  }, [movingId, movingPart]);
  const guard = useContextGuard(true);
  const circuit = useMemo(() => ({ parts, wires }), [parts, wires]); // sent to the simulator only when it changes
  // points a wire can be dragged from/to: every UNO pin, and the holes nothing sits in yet
  const targets = useMemo(() => {
    const used = api.getState().usedPins();
    const holes = parts.filter((p) => p.type === 'breadboard').flatMap((b) => BB_HOLES.map((h) => `${b.id}.${h}`));
    return [...UNO_PINS.map((p) => `uno.${p}`), ...[...holes, ...parts.flatMap(partPoints)].filter((h) => !used.has(h))];
  }, [api, parts, wires]);

  // While Build is open the board runs the build's program: code, compiled program and compiler messages are
  // swapped in, and Home gets its own back afterwards.
  useEffect(() => {
    const wb = useWorkbenchStore.getState();
    const home = { code: wb.code, program: wb.program, diagnostics: wb.diagnostics, showCurrent: wb.showCurrent, view: wb.view };
    wb.setRunning(false);
    wb.setView(api.getState().parts.some((p) => 'x' in p.at) ? 'bench' : 'circuit'); // modules on the bench: show it all
    useWorkbenchStore.setState({ diagnostics: [], showCurrent: false });
    wb.setCode(api.getState().code);
    const unsub = useWorkbenchStore.subscribe((s) => { if (s.code !== api.getState().code) api.getState().setCode(s.code); });
    if (isTestMode()) (window.__rq ??= { debug: {} }).debug.build = () => api.getState();
    return () => {
      unsub();
      const w = useWorkbenchStore.getState();
      w.setRunning(false);
      useWorkbenchStore.setState({ code: home.code, program: home.program, diagnostics: home.diagnostics, showCurrent: home.showCurrent, circuitState: null, view: home.view === 'bench' ? 'circuit' : home.view });
    };
  }, [api]);

  // Shortcuts for circuit edits leave the code editor and other form fields alone.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && movingId) { cancelPlacement(); return; }
      const target = e.target;
      if (e.defaultPrevented || e.altKey || (target instanceof HTMLElement && (target.isContentEditable || target.closest('input, textarea, select')))) return;
      const state = api.getState();
      const key = e.key.toLowerCase();
      if (e.ctrlKey || e.metaKey) {
        if (key === 'z' && !e.shiftKey) { e.preventDefault(); state.undo(); }
        else if (key === 'y' || (key === 'z' && e.shiftKey)) { e.preventDefault(); state.redo(); }
      } else if (key === 'delete' && state.selected) {
        const id = state.selected;
        if (state.parts.some(part => part.id === id)) { e.preventDefault(); state.removePart(id); }
        else if (state.wires.some(wire => wire.id === id)) { e.preventDefault(); state.removeWire(id); }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [api, movingId]);

  return (
    <main className={project ? "app layout build-layout" : "app layout build-layout free-build"} data-testid="build-screen">
      <NavBar current={project ? 'projects' : 'build'} onNavigate={onNavigate} />
      <Header />
      <section className="viewer" data-testid="viewer" aria-label={t('viewer.toolbar')}>
        <GlErrorBoundary onReload={guard.reload}>
          <Workbench key={guard.canvasKey} recoveryMode={guard.canvasKey > 0} onCanvas={guard.onCanvas} onBackgroundTap={() => select(null)}>
            {movingPart && <PlacementProjection projection={projectPlacement} boards={PART_DEFS[movingPart.type].bench ? undefined : parts} />}
            <SimClock circuit={circuit} inputs={inputs} burns={burns} onBurns={setBurns} />
            <WireDragger targets={targets} parts={parts} color="#F28C16" onWire={(a, b) => { if (addWire(a, b)) setTab('wiring'); }} />
            <BuildScene burns={burns} parts={parts} wires={wires} inputs={inputs} partStates={circuitState?.parts ?? {}} wireVolts={labels && running ? circuitState?.wireVolts : undefined} flow={{ active: showCurrent && !!circuitState && anyCurrent(circuitState.parts), volts: circuitState?.wireVolts ?? {} }} pin13={pinHigh} rx={rxLed} tx={txLed} onPick={select} onMove={dragPart} selected={selected} onInput={setInput} />
          </Workbench>
        </GlErrorBoundary>
        {guard.state === 'ok' && <StatusPill pin13={false} />}
        <ViewerToolbar parts={parts} />
        {guard.state === 'ok' && (movingPart ? (
          <>
            <div className="viewer-placement-target"
              onPointerDown={event => { placementPress.current = { x: event.clientX, y: event.clientY }; }}
              onPointerCancel={() => { placementPress.current = null; }}
              onClick={event => {
                const start = placementPress.current;
                placementPress.current = null;
                if (start && Math.hypot(event.clientX - start.x, event.clientY - start.y) < DRAG_SLOP_PX) {
                  placePart(event.clientX, event.clientY);
                }
              }} />
            <div className="viewer-selection">
              <span role="status">{placementError ? '这里放不下，请换个位置' : '点击图中目标位置'}</span>
              <button className="viewer-selection__move" type="button" onClick={cancelPlacement}>取消移动</button>
            </div>
          </>
        ) : <SelectionTools onMove={id => { setPlacementError(false); setMovingId(id); }} />)}
        <BuzzerSound />
        <GlGuardCard state={guard.state} onReload={guard.reload} />
      </section>
      <div className="side build-side" data-expand={panel ?? undefined}>
        <div className="build-history" role="toolbar" aria-label={t('build.history')}>
          <button type="button" onClick={() => api.getState().undo()} disabled={!canUndo} title={t('build.undo.key')} aria-label={t('build.undo')}>
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M9 14 4 9l5-5" /><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" /></svg>
          </button>
          <button type="button" onClick={() => api.getState().redo()} disabled={!canRedo} title={t('build.redo.key')} aria-label={t('build.redo')}>
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="m15 14 5-5-5-5" /><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13" /></svg>
          </button>
        </div>
        <BurnCard />
        {message && <p className="build-message" role="status">{message}</p>}
        <PartWindow />
        <section className={`card build-card${tab === 'code' ? ' build-card--tabs-only' : ''}`}>
          <div className="tabs" role="tablist" aria-label={t('build.tabs')}>
            {tabs.map((k) => (
              <button key={k} type="button" role="tab" aria-selected={tab === k} className={tab === k ? 'is-on' : ''} onClick={() => setTab(k)}>{t(`build.tab.${k}` as StringKey)}</button>
            ))}
          </div>
          {tab === 'about' && project && <ProjectAbout project={project} onRun={() => setTab('code')} />}
          {tab === 'parts' && <PartsPanel gallery={!project} />}
          {tab === 'wiring' && <><WiringWarnings /><WiringTable /></>}
        </section>
        {tab === 'code' && <><WiringWarnings /><CodeCard panel={panel} onPanel={setPanel} /></>}
      </div>
    </main>
  );
}

function SelectionTools({ onMove }: { onMove(id: string): void }) {
  const part = useBuild(state => state.parts.find(item => item.id === state.selected));
  const wire = useBuild(state => state.wires.find(item => item.id === state.selected));
  const removePart = useBuild(state => state.removePart);
  const removeWire = useBuild(state => state.removeWire);
  if (!part && !wire) return null;

  const name = wire ? `跳线 · ${pinLabel(wire.from)} → ${pinLabel(wire.to)}` : part && label(part.id, part.type);
  const remove = () => { if (part) removePart(part.id); else if (wire) removeWire(wire.id); };
  return (
    <div className="viewer-selection">
      <span title={name}>{name}</span>
      {part && <button className="viewer-selection__move" type="button" onClick={() => onMove(part.id)}>移动</button>}
      <button type="button" aria-label={`删除所选${part ? '元件' : '跳线'}`} onClick={remove}>删除</button>
    </div>
  );
}

function PartsPanel({ gallery }: { gallery: boolean }) {
  const parts = useBuild((s) => s.parts);
  const addPart = useBuild((s) => s.addPart);
  const removePart = useBuild((s) => s.removePart);
  const select = useBuild((s) => s.select);
  return (
    <div className="parts-panel">
      <h3>{t('build.library')}</h3>
      <p className="build-note">{t('build.dragHint')}</p>
      {CATEGORIES.map((c) => (
        <section key={c.key} className="part-library__group" aria-label={t(`build.cat.${c.key}` as StringKey)}>
          <h4>{t(`build.cat.${c.key}` as StringKey)}</h4>
          <ul className="part-library">
            {c.types.map((type) => (
              <li key={type} className="part-card">
                {gallery ? (
                  <>
                    <img src={componentThumb(type)} alt="" width="56" height="48" loading="lazy" />
                    <b title={t(`build.part.${type}.text` as StringKey)}>{partName(type)}</b>
                  </>
                ) : (
                  <span><b>{partName(type)}</b><small>{t(`build.part.${type}.text` as StringKey)}</small></span>
                )}
                <button type="button" className="part-card__add" aria-label={fill(t('build.add'), partName(type))} onClick={() => { const id = addPart(type); if (id) select(id); }}>+</button>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <h3>{t('build.bench')}</h3>
      <ul className="bench-list" aria-label={t('build.bench')}>
        <li>{t('build.uno')}</li>
        {parts.map((p) => (
          <li key={p.id}>
            <button type="button" className="bench-list__name" onClick={() => select(p.id)}>{label(p.id, p.type)} <small>{placeLabel(p)}</small></button>
            <button type="button" className="bench-list__remove" aria-label={fill(t('build.remove'), label(p.id, p.type))} onClick={() => removePart(p.id)}>×</button>
          </li>
        ))}
      </ul>
    </div>
  );
}
