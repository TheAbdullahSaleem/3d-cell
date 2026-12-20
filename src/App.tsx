import { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Moon, PanelLeft, Sun, X } from 'lucide-react';
import type { FocusRequest, ViewMode } from './components/CellCanvas';

const CellCanvas = lazy(() =>
  import('./components/CellCanvas').then((m) => ({ default: m.CellCanvas }))
);
const OrganelleViewer = lazy(() =>
  import('./components/OrganelleViewer').then((m) => ({ default: m.OrganelleViewer }))
);
const GenericCellCanvas = lazy(() =>
  import('./components/GenericCellCanvas').then((m) => ({ default: m.GenericCellCanvas }))
);
import { ControlDock } from './components/ControlDock';
import { InspectorPanel } from './components/InspectorPanel';
import {
  MobileBottomBar,
  MobileControlsSheet,
  type MobileSheet,
} from './components/MobileShell';
import { OrganelleSidebar } from './components/OrganelleSidebar';
import { CellPickerModal } from './components/CellPickerModal';
import { CELL_TYPE_MAP, type CellTypeId } from './data/cellTypes';
import { ORGANELLES, ORGANELLE_MAP } from './data/organelles';
import { PLANT_CELL_ORGANELLES, PLANT_SHELL_IDS } from './data/plantCell';
import {
  BACTERIA_ORGANELLES,
  BACTERIA_SHELL_IDS,
  FUNGAL_ORGANELLES,
  FUNGAL_SHELL_IDS,
  NEURON_ORGANELLES,
  NEURON_SHELL_IDS,
} from './data/extraCells';
import { buildPlantCell } from './three/buildPlantCell';
import { buildBacterialCell, buildFungalCell, buildNeuronCell } from './three/buildExtraCells';

const SHELL_IDS = new Set(['plasma-membrane', 'cytoplasm']);
const BUILD_ORDER = ORGANELLES.filter((o) => !SHELL_IDS.has(o.id)).map((o) => o.id);
const PLANT_BUILD_ORDER = PLANT_CELL_ORGANELLES.filter((o) => !PLANT_SHELL_IDS.has(o.id)).map((o) => o.id);
const BACTERIA_BUILD_ORDER = BACTERIA_ORGANELLES.filter((o) => !BACTERIA_SHELL_IDS.has(o.id)).map((o) => o.id);
const NEURON_BUILD_ORDER = NEURON_ORGANELLES.filter((o) => !NEURON_SHELL_IDS.has(o.id)).map((o) => o.id);
const FUNGAL_BUILD_ORDER = FUNGAL_ORGANELLES.filter((o) => !FUNGAL_SHELL_IDS.has(o.id)).map((o) => o.id);
const PLANT_ORGANELLE_MAP = new Map(PLANT_CELL_ORGANELLES.map((o) => [o.id, o]));
const BACTERIA_ORGANELLE_MAP = new Map(BACTERIA_ORGANELLES.map((o) => [o.id, o]));
const NEURON_ORGANELLE_MAP = new Map(NEURON_ORGANELLES.map((o) => [o.id, o]));
const FUNGAL_ORGANELLE_MAP = new Map(FUNGAL_ORGANELLES.map((o) => [o.id, o]));
const ANIMAL_ID_SET = new Set(ORGANELLES.map((o) => o.id));

export function App() {
  const [cellType, setCellType] = useState<CellTypeId>('animal');
  const [cellPickerOpen, setCellPickerOpen] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>('model');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [inspectedOrganelleId, setInspectedOrganelleId] = useState<string | null>(null);
  const [selectedSubpartId, setSelectedSubpartId] = useState<string | null>(null);
  const [hiddenIds, setHiddenIds] = useState<Set<string>>(() => new Set(BUILD_ORDER));
  const [autoBuild, setAutoBuild] = useState(false);
  const [cutaway, setCutaway] = useState(0.62);
  const [explode, setExplode] = useState(0);
  const [showLabels, setShowLabels] = useState(false);
  const [autoRotate, setAutoRotate] = useState(false);
  const [liveSim, setLiveSim] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileSheet, setMobileSheet] = useState<MobileSheet>('none');
  const [focusRequest, setFocusRequest] = useState<FocusRequest>({
    organelleId: null,
    nonce: 0,
  });
  const [tourIndex, setTourIndex] = useState<number | null>(null);
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    const saved = typeof window !== 'undefined' ? localStorage.getItem('cell-theme') : null;
    return saved === 'light' ? 'light' : 'dark';
  });

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('cell-theme', theme);
  }, [theme]);

  const activeCell = CELL_TYPE_MAP.get(cellType) ?? CELL_TYPE_MAP.get('animal')!;
  const isCellBuilt = true;
  const activeOrganelles =
    cellType === 'plant'
      ? PLANT_CELL_ORGANELLES
      : cellType === 'bacteria'
        ? BACTERIA_ORGANELLES
        : cellType === 'neuron'
          ? NEURON_ORGANELLES
          : cellType === 'fungal'
            ? FUNGAL_ORGANELLES
            : ORGANELLES;
  const activeOrganelleMap =
    cellType === 'plant'
      ? PLANT_ORGANELLE_MAP
      : cellType === 'bacteria'
        ? BACTERIA_ORGANELLE_MAP
        : cellType === 'neuron'
          ? NEURON_ORGANELLE_MAP
          : cellType === 'fungal'
            ? FUNGAL_ORGANELLE_MAP
            : ORGANELLE_MAP;
  const activeBuildOrder =
    cellType === 'plant'
      ? PLANT_BUILD_ORDER
      : cellType === 'bacteria'
        ? BACTERIA_BUILD_ORDER
        : cellType === 'neuron'
          ? NEURON_BUILD_ORDER
          : cellType === 'fungal'
            ? FUNGAL_BUILD_ORDER
            : BUILD_ORDER;

  const selectedOrganelle = useMemo(
    () => (selectedId ? activeOrganelleMap.get(selectedId) ?? null : null),
    [selectedId, activeOrganelleMap]
  );

  const isIsolated = useMemo(() => {
    if (!selectedId) return false;
    return hiddenIds.size === activeOrganelles.length - 1 && !hiddenIds.has(selectedId);
  }, [hiddenIds, selectedId, activeOrganelles.length]);

  const flyTo = useCallback((id: string | null) => {
    setFocusRequest((prev) => ({ organelleId: id, nonce: prev.nonce + 1 }));
  }, []);

  const handleSelect = useCallback(
    (id: string | null) => {
      setSelectedId(id);
      setSelectedSubpartId(null);
      if (id) {
        if (inspectedOrganelleId && inspectedOrganelleId !== id) {
          setInspectedOrganelleId(id);
        }
        setHiddenIds((prev) => {
          if (!prev.has(id)) return prev;
          const next = new Set(prev);
          next.delete(id);
          return next;
        });
        if (!inspectedOrganelleId) flyTo(id);
        setMobileSheet('none');
      }
    },
    [flyTo, inspectedOrganelleId]
  );

  const handleToggleVisibility = useCallback((id: string) => {
    setViewMode('layers');
    setHiddenIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const handleShowAll = useCallback(() => {
    setAutoBuild(false);
    setHiddenIds(new Set());
  }, []);

  const handleResetToShell = useCallback(() => {
    setAutoBuild(false);
    setHiddenIds(new Set(activeBuildOrder));
    setSelectedId(null);
  }, [activeBuildOrder]);

  const nextToAddId = useMemo(
    () => activeBuildOrder.find((id) => hiddenIds.has(id)) ?? null,
    [hiddenIds, activeBuildOrder]
  );

  const lastAddedId = useMemo(() => {
    for (let i = activeBuildOrder.length - 1; i >= 0; i--) {
      if (!hiddenIds.has(activeBuildOrder[i])) return activeBuildOrder[i];
    }
    return null;
  }, [hiddenIds, activeBuildOrder]);

  const handleAddNextLayer = useCallback(() => {
    if (!nextToAddId) {
      setAutoBuild(false);
      return;
    }
    setHiddenIds((prev) => {
      const next = new Set(prev);
      next.delete(nextToAddId);
      return next;
    });
    setSelectedId(nextToAddId);
  }, [nextToAddId]);

  const handleRemoveLastLayer = useCallback(() => {
    setAutoBuild(false);
    if (!lastAddedId) return;
    setHiddenIds((prev) => {
      const next = new Set(prev);
      next.add(lastAddedId);
      return next;
    });
    if (selectedId === lastAddedId) setSelectedId(null);
  }, [lastAddedId, selectedId]);

  useEffect(() => {
    if (!autoBuild || viewMode !== 'layers') return;
    if (!nextToAddId) {
      setAutoBuild(false);
      return;
    }
    const timer = window.setTimeout(handleAddNextLayer, 850);
    return () => window.clearTimeout(timer);
  }, [autoBuild, viewMode, nextToAddId, handleAddNextLayer]);

  const handleToggleIsolate = useCallback(() => {
    if (!selectedId) return;
    setViewMode('layers');
    if (isIsolated) {
      setHiddenIds(new Set());
    } else {
      setHiddenIds(
        new Set(activeOrganelles.filter((o) => o.id !== selectedId).map((o) => o.id))
      );
      flyTo(selectedId);
    }
  }, [isIsolated, selectedId, flyTo, activeOrganelles]);

  const handleResetView = useCallback(() => {
    setAutoBuild(false);
    setLiveSim(false);
    setInspectedOrganelleId(null);
    setSelectedSubpartId(null);
    setHiddenIds(viewMode === 'layers' ? new Set(activeBuildOrder) : new Set());
    setCutaway(0.62);
    setExplode(0);
    setAutoRotate(false);
    setTourIndex(null);
    setSelectedId(null);
    setMobileSheet('none');
    flyTo(null);
  }, [flyTo, viewMode, activeBuildOrder]);

  const handleToggleLiveSim = useCallback(() => {
    setLiveSim((prev) => {
      const next = !prev;
      if (next) {
        setViewMode('layers');
        setHiddenIds((cur) => (cur.size >= activeBuildOrder.length ? new Set() : cur));
      }
      return next;
    });
  }, [activeBuildOrder.length]);

  const startTour = useCallback(() => {
    setViewMode('layers');
    setHiddenIds(new Set());
    setCutaway(0.68);
    setExplode(0);
    setAutoRotate(false);
    setTourIndex(0);
    setMobileSheet('none');
    const first = activeOrganelles[0];
    setSelectedId(first.id);
    flyTo(first.id);
  }, [flyTo, activeOrganelles]);

  const stepTour = useCallback(
    (delta: number) => {
      if (tourIndex === null) return;
      const nextIdx = (tourIndex + delta + activeOrganelles.length) % activeOrganelles.length;
      setTourIndex(nextIdx);
      const org = activeOrganelles[nextIdx];
      setSelectedId(org.id);
      flyTo(org.id);
    },
    [tourIndex, flyTo, activeOrganelles]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (e.key === 'l' || e.key === 'L') setShowLabels((v) => !v);
      else if (e.key === 'r' || e.key === 'R') setAutoRotate((v) => !v);
      else if (e.key === 'Escape') {
        if (inspectedOrganelleId) {
          setInspectedOrganelleId(null);
          setSelectedSubpartId(null);
          return;
        }
        setSelectedId(null);
        setTourIndex(null);
        setMobileSheet('none');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [inspectedOrganelleId]);

  return (
    <div className="relative flex h-screen w-screen flex-col overflow-hidden bg-[var(--bg-page)] text-[var(--text-primary)]">
      {/* Floating Top Header Modules */}
      <header className="pointer-events-none absolute inset-x-3 top-3 z-30 flex items-center justify-between gap-2 sm:inset-x-4">
        <div className="panel-surface pointer-events-auto flex items-center gap-2.5 rounded-md px-2.5 py-1.5">
          {!sidebarOpen && !inspectedOrganelleId && (
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open structures panel"
              className="btn-press hidden cursor-pointer rounded-sm p-1 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle-hover)] hover:text-[var(--text-primary)] lg:inline-flex"
            >
              <PanelLeft className="h-4 w-4" />
            </button>
          )}
          <div className="flex items-center gap-2">
            <img
              src="/logo.png"
              alt="Animal Cell logo"
              className="h-7 w-7 shrink-0 rounded-sm border border-[var(--border-subtle)] object-cover shadow-xs"
            />
            <div className="flex items-baseline gap-1.5">
              <h1 className="text-xs font-bold tracking-tight text-[var(--text-primary)] sm:text-sm">
                {activeCell.name}
              </h1>
              <span className="font-mono-tech hidden text-[10px] text-[var(--text-secondary)] sm:inline">
                {activeCell.scale}
              </span>
            </div>
          </div>
          <div className="h-4 w-px bg-[var(--border-subtle)]" />
          <button
            type="button"
            onClick={() => setCellPickerOpen(true)}
            className="btn-press cursor-pointer rounded-[3px] bg-[var(--bg-subtle)] px-2 py-1 text-[11px] font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle-hover)]"
          >
            Choose Cell
          </button>
        </div>

        {/* Mode Switch or Back to Cell when inspecting an organelle */}
        {inspectedOrganelleId ? (
          <button
            type="button"
            onClick={() => {
              setInspectedOrganelleId(null);
              setSelectedSubpartId(null);
            }}
            className="btn-press pointer-events-auto flex cursor-pointer items-center gap-1.5 rounded-md bg-[var(--btn-solid-bg)] px-3.5 py-1.5 text-xs font-semibold text-[var(--btn-solid-text)] shadow-sm hover:bg-[var(--btn-solid-hover)]"
          >
            <span>Back to Cell</span>
          </button>
        ) : (
          <div
            role="group"
            aria-label="3D view mode"
            className="panel-surface pointer-events-auto flex items-center gap-0.5 rounded-md p-1"
          >
            <button
              type="button"
              onClick={() => {
                setAutoBuild(false);
                setViewMode('model');
              }}
              className={`btn-press cursor-pointer rounded-sm px-3 py-1 text-xs font-semibold ${
                viewMode === 'model'
                  ? 'bg-[var(--accent)] text-[var(--accent-ink)] shadow-xs'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]'
              }`}
            >
              <span className="sm:hidden">Specimen</span>
              <span className="hidden sm:inline">3D Specimen</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setViewMode('layers');
                setHiddenIds(new Set(BUILD_ORDER));
                setSelectedId(null);
                setAutoBuild(false);
              }}
              className={`btn-press cursor-pointer rounded-sm px-3 py-1 text-xs font-semibold ${
                viewMode === 'layers'
                  ? 'bg-[var(--accent)] text-[var(--accent-ink)] shadow-xs'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]'
              }`}
            >
              <span className="sm:hidden">Layers</span>
              <span className="hidden sm:inline">Dissect Layers</span>
            </button>
            <button
              type="button"
              onClick={() => {
                const target = selectedId ?? 'ribosomes';
                setSelectedId(target);
                setInspectedOrganelleId(target);
                setSelectedSubpartId(null);
              }}
              className="btn-press cursor-pointer rounded-sm px-3 py-1 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--accent-soft)]"
            >
              <span className="sm:hidden">Organelles</span>
              <span className="hidden sm:inline">Organelle Lab</span>
            </button>
          </div>
        )}

        {/* Right: Theme Toggle + Desktop Tour */}
        <div className="pointer-events-auto flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
            className="panel-surface btn-press flex cursor-pointer items-center justify-center rounded-md p-2 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle-hover)] hover:text-[var(--text-primary)]"
          >
            {theme === 'dark' ? (
              <Sun className="h-3.5 w-3.5 text-yellow-400" />
            ) : (
              <Moon className="h-3.5 w-3.5 text-zinc-800" />
            )}
          </button>

          {tourIndex === null ? (
            <button
              type="button"
              onClick={startTour}
              className="panel-surface btn-press hidden cursor-pointer items-center rounded-md px-3.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle-hover)] lg:flex"
            >
              <span>Guided Tour</span>
            </button>
          ) : (
            <div className="panel-surface flex items-center gap-0.5 rounded-md px-1.5 py-1">
              <button
                type="button"
                onClick={() => stepTour(-1)}
                aria-label="Previous organelle in tour"
                className="btn-press cursor-pointer rounded-sm p-1 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle-hover)] hover:text-[var(--text-primary)]"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <span className="font-mono-tech px-1.5 text-[11px] font-medium text-[var(--text-primary)]">
                {tourIndex + 1}/{ORGANELLES.length}
              </span>
              <button
                type="button"
                onClick={() => stepTour(1)}
                aria-label="Next organelle in tour"
                className="btn-press cursor-pointer rounded-sm p-1 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle-hover)] hover:text-[var(--text-primary)]"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setTourIndex(null)}
                aria-label="Exit guided tour"
                className="btn-press cursor-pointer rounded-sm p-1 text-[var(--text-muted)] hover:bg-[var(--bg-subtle-hover)] hover:text-[var(--text-primary)]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Main Workspace (full-bleed viewport) */}
      <div className="relative flex min-h-0 flex-1">
        {/* Desktop Floating Left Rail */}
        {isCellBuilt && !inspectedOrganelleId && (
          <div className="pointer-events-none absolute bottom-20 left-4 top-16 z-20 hidden lg:flex">
            <div className="pointer-events-auto flex max-h-full">
              <OrganelleSidebar
                organelles={activeOrganelles}
                selectedId={selectedId}
                hiddenIds={hiddenIds}
                isOpen={sidebarOpen}
                variant="rail"
                onSetOpen={setSidebarOpen}
                onSelect={handleSelect}
                onToggleVisibility={handleToggleVisibility}
                onShowAll={handleShowAll}
              />
            </div>
          </div>
        )}

        {/* Center 3D Viewport: Cell Viewer OR Dedicated Organelle Viewer */}
        <main className="relative h-full w-full min-w-0 flex-1">
          {!isCellBuilt ? (
            <div className="studio-canvas-bg flex h-full w-full items-center justify-center p-6">
              <div className="panel-surface flex max-w-md flex-col items-start gap-3 rounded-md p-6">
                <div className="flex w-full items-center justify-between gap-2">
                  <span className="text-sm font-bold text-[var(--text-primary)]">
                    {activeCell.name}
                  </span>
                  <span className="font-mono-tech rounded-[3px] bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--accent-text)]">
                    Coming next
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                  {activeCell.description}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {activeCell.highlights.map((h) => (
                    <span
                      key={h}
                      className="rounded-[3px] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]"
                    >
                      {h}
                    </span>
                  ))}
                </div>
                <div className="mt-1 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setCellType('animal')}
                    className="btn-press cursor-pointer rounded-sm bg-[var(--accent)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)]"
                  >
                    Back to Animal Cell
                  </button>
                  <button
                    type="button"
                    onClick={() => setCellPickerOpen(true)}
                    className="btn-press cursor-pointer rounded-sm border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle-hover)]"
                  >
                    Choose Cell
                  </button>
                </div>
              </div>
            </div>
          ) : (
          <Suspense
              fallback={
                <div className="flex h-full w-full items-center justify-center text-xs font-medium text-[var(--text-secondary)]">
                  Initializing 3D viewport...
                </div>
              }
          >
            {inspectedOrganelleId ? (
              <OrganelleViewer
                organelleId={inspectedOrganelleId}
                selectedSubpartId={selectedSubpartId}
                onSelectSubpart={(spId) => {
                  setSelectedSubpartId(spId);
                  if (spId) {
                    setSelectedId(inspectedOrganelleId);
                    if (window.innerWidth < 1024) setMobileSheet('info');
                  }
                }}
                onOpenDetails={() => {
                  setSelectedId(inspectedOrganelleId);
                  if (window.innerWidth < 1024) setMobileSheet('info');
                }}
                onSwitchOrganelle={(id) => {
                  setInspectedOrganelleId(id);
                  setSelectedId(id);
                  setSelectedSubpartId(null);
                }}
                onZoomExitToCell={() => {
                  setInspectedOrganelleId(null);
                  setSelectedSubpartId(null);
                }}
              />
            ) : cellType === 'plant' ? (
              <GenericCellCanvas
                builderKey="plant"
                viewMode={viewMode}
                specimenUrl="/models/plant-cell.glb"
                specimenRotation={[0, -Math.PI / 2, 0]}
                buildCell={buildPlantCell}
                organelles={PLANT_CELL_ORGANELLES}
                selectedId={selectedId}
                hoveredId={hoveredId}
                hiddenIds={hiddenIds}
                cutaway={cutaway}
                explode={explode}
                showLabels={showLabels}
                autoRotate={autoRotate}
                focusRequest={focusRequest}
                onSelect={handleSelect}
                onHover={setHoveredId}
                onOpenDetails={() => {
                  if (window.innerWidth < 1024) setMobileSheet('info');
                }}
              />
            ) : cellType === 'bacteria' ? (
              <GenericCellCanvas
                builderKey="bacteria"
                viewMode={viewMode}
                specimenUrl="/models/bacteria-wall.glb"
                specimenTint={0x6b8e3f}
                specimenOrganelleIds={['capsule', 'cell-wall', 'plasma-membrane', 'pili']}
                buildCell={buildBacterialCell}
                organelles={BACTERIA_ORGANELLES}
                selectedId={selectedId}
                hoveredId={hoveredId}
                hiddenIds={hiddenIds}
                cutaway={cutaway}
                explode={explode}
                showLabels={showLabels}
                autoRotate={autoRotate}
                focusRequest={focusRequest}
                onSelect={handleSelect}
                onHover={setHoveredId}
                onOpenDetails={() => {
                  if (window.innerWidth < 1024) setMobileSheet('info');
                }}
              />
            ) : cellType === 'neuron' ? (
              <GenericCellCanvas
                builderKey="neuron"
                viewMode={viewMode}
                specimenUrl="/models/neuron.glb"
                specimenTint={0x7f6cb5}
                specimenOrganelleIds={['soma', 'dendrites', 'axon', 'axon-terminals']}
                buildCell={buildNeuronCell}
                organelles={NEURON_ORGANELLES}
                selectedId={selectedId}
                hoveredId={hoveredId}
                hiddenIds={hiddenIds}
                cutaway={cutaway}
                explode={explode}
                showLabels={showLabels}
                autoRotate={autoRotate}
                focusRequest={focusRequest}
                onSelect={handleSelect}
                onHover={setHoveredId}
                onOpenDetails={() => {
                  if (window.innerWidth < 1024) setMobileSheet('info');
                }}
              />
            ) : cellType === 'fungal' ? (
              <GenericCellCanvas
                builderKey="fungal"
                viewMode={viewMode}
                buildCell={buildFungalCell}
                organelles={FUNGAL_ORGANELLES}
                selectedId={selectedId}
                hoveredId={hoveredId}
                hiddenIds={hiddenIds}
                cutaway={cutaway}
                explode={explode}
                showLabels={showLabels}
                autoRotate={autoRotate}
                focusRequest={focusRequest}
                onSelect={handleSelect}
                onHover={setHoveredId}
                onOpenDetails={() => {
                  if (window.innerWidth < 1024) setMobileSheet('info');
                }}
              />
            ) : (
              <CellCanvas
                viewMode={viewMode}
                selectedId={selectedId}
                hoveredId={hoveredId}
                inspectedOrganelleId={null}
                selectedSubpartId={selectedSubpartId}
                hiddenIds={hiddenIds}
                cutaway={cutaway}
                explode={explode}
                showLabels={showLabels}
                autoRotate={autoRotate}
                liveSim={liveSim}
                focusRequest={focusRequest}
                onSelect={handleSelect}
                onHover={setHoveredId}
                onOpenDetails={() => {
                  if (window.innerWidth < 1024) setMobileSheet('info');
                }}
                onZoomEnterOrganelle={(id) => {
                  setSelectedId(id);
                  setInspectedOrganelleId(id);
                  setSelectedSubpartId(null);
                  setViewMode('layers');
                  setHiddenIds((prev) => {
                    if (!prev.has(id)) return prev;
                    const next = new Set(prev);
                    next.delete(id);
                    return next;
                  });
                }}
                onSelectSubpart={setSelectedSubpartId}
              />
            )}
          </Suspense>
          )}

          {/* Quick-open pill when an organelle is selected in Dissect Layers */}
          {isCellBuilt &&
            !inspectedOrganelleId &&
            selectedOrganelle &&
            ANIMAL_ID_SET.has(selectedOrganelle.id) && (
            <div
              className={`pointer-events-none absolute inset-x-0 z-10 flex justify-center px-3 ${
                liveSim ? 'top-26' : 'top-16'
              }`}
            >
              <button
                type="button"
                onClick={() => {
                  setInspectedOrganelleId(selectedOrganelle.id);
                  setSelectedSubpartId(null);
                  setMobileSheet('none');
                }}
                className="panel-surface btn-press pointer-events-auto flex cursor-pointer items-center rounded-md px-3.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle-hover)]"
              >
                <span>Open {selectedOrganelle.name} in Organelle Lab</span>
              </button>
            </div>
          )}
        </main>

        {/* Desktop Floating Right Inspector */}
        {isCellBuilt && selectedOrganelle && (
          <div className="pointer-events-none absolute bottom-36 right-4 top-16 z-20 hidden lg:flex">
            <div className="pointer-events-auto flex max-h-full">
              <InspectorPanel
              organelle={selectedOrganelle}
              isIsolated={isIsolated}
              isInspectingModel={inspectedOrganelleId === selectedOrganelle.id}
              selectedSubpartId={selectedSubpartId}
              canOpenLab={ANIMAL_ID_SET.has(selectedOrganelle.id)}
              onFocus={() => flyTo(selectedOrganelle.id)}
              onToggleIsolate={handleToggleIsolate}
              onExploreModel={() => {
                setInspectedOrganelleId(selectedOrganelle.id);
                setSelectedSubpartId(null);
              }}
              onExitExploreModel={() => {
                setInspectedOrganelleId(null);
                setSelectedSubpartId(null);
              }}
              onSelectSubpart={setSelectedSubpartId}
              onClose={() => {
                setSelectedSubpartId(null);
                setSelectedId(null);
                setTourIndex(null);
              }}
            />
            </div>
          </div>
        )}

        {/* Mobile Bottom Sheet Host (only one sheet open at a time, never overlaps) */}
        {mobileSheet !== 'none' && (
          <div className="absolute inset-x-0 bottom-0 z-20 lg:hidden">
            {mobileSheet === 'structures' && (
              <OrganelleSidebar
                organelles={activeOrganelles}
                selectedId={selectedId}
                hiddenIds={hiddenIds}
                isOpen={true}
                variant="sheet"
                onSetOpen={() => setMobileSheet('none')}
                onSelect={handleSelect}
                onToggleVisibility={handleToggleVisibility}
                onShowAll={handleShowAll}
              />
            )}

            {mobileSheet === 'info' &&
              (selectedOrganelle ? (
                <InspectorPanel
                  organelle={selectedOrganelle}
                  isIsolated={isIsolated}
                  isInspectingModel={inspectedOrganelleId === selectedOrganelle.id}
                  selectedSubpartId={selectedSubpartId}
                  canOpenLab={ANIMAL_ID_SET.has(selectedOrganelle.id)}
                  onFocus={() => {
                    flyTo(selectedOrganelle.id);
                    setMobileSheet('none');
                  }}
                  onToggleIsolate={handleToggleIsolate}
                  onExploreModel={() => {
                    setInspectedOrganelleId(selectedOrganelle.id);
                    setSelectedSubpartId(null);
                    setMobileSheet('none');
                  }}
                  onExitExploreModel={() => {
                    setInspectedOrganelleId(null);
                    setSelectedSubpartId(null);
                  }}
                  onSelectSubpart={setSelectedSubpartId}
                  onClose={() => setMobileSheet('none')}
                />
              ) : (
                <div className="chrome-bar animate-panel-in flex flex-col gap-3 rounded-t-lg border-t px-4 py-5 text-center">
                  <p className="text-xs font-medium text-[var(--text-secondary)]">
                    No organelle selected yet. Tap a structure in{' '}
                    <button
                      type="button"
                      onClick={() => setMobileSheet('structures')}
                      className="font-semibold text-[var(--text-primary)] underline decoration-yellow-400"
                    >
                      Structures
                    </button>{' '}
                    or tap directly on the 3D cell in Layers mode.
                  </p>
                </div>
              ))}

            {mobileSheet === 'controls' && (
              <MobileControlsSheet
                viewMode={viewMode}
                cutaway={cutaway}
                explode={explode}
                showLabels={showLabels}
                autoRotate={autoRotate}
                liveSim={liveSim}
                canAddAll={Boolean(nextToAddId)}
                canResetShell={Boolean(lastAddedId)}
                onCutawayChange={(v) => {
                  setViewMode('layers');
                  setCutaway(v);
                }}
                onExplodeChange={(v) => {
                  setViewMode('layers');
                  setExplode(v);
                }}
                onToggleLabels={() => {
                  setViewMode('layers');
                  setShowLabels((v) => !v);
                }}
                onToggleAutoRotate={() => setAutoRotate((v) => !v)}
                onToggleLiveSim={handleToggleLiveSim}
                onShowAllLayers={handleShowAll}
                onResetToShell={handleResetToShell}
                onResetView={handleResetView}
                onClose={() => setMobileSheet('none')}
              />
            )}
          </div>
        )}
      </div>

      {/* Desktop Unified Bottom Bar (hidden when OrganelleViewer has its own bar) */}
      {isCellBuilt && !inspectedOrganelleId && (
        <ControlDock
        viewMode={viewMode}
        cutaway={cutaway}
        explode={explode}
        showLabels={showLabels}
        autoRotate={autoRotate}
        liveSim={liveSim}
        visibleLayerCount={activeOrganelles.length - hiddenIds.size}
        totalLayerCount={activeOrganelles.length}
        nextOrganelleName={
          nextToAddId ? activeOrganelleMap.get(nextToAddId)?.name ?? null : null
        }
        canRemoveLast={Boolean(lastAddedId)}
        autoBuild={autoBuild}
        onCutawayChange={(v) => {
          setViewMode('layers');
          setCutaway(v);
        }}
        onExplodeChange={(v) => {
          setViewMode('layers');
          setExplode(v);
        }}
        onToggleLabels={() => {
          setShowLabels((v) => !v);
        }}
        onToggleAutoRotate={() => setAutoRotate((v) => !v)}
        onToggleLiveSim={handleToggleLiveSim}
        onResetView={handleResetView}
        onAddNextLayer={handleAddNextLayer}
        onRemoveLastLayer={handleRemoveLastLayer}
        onToggleAutoBuild={() => {
          if (!nextToAddId) {
            setHiddenIds(new Set(activeBuildOrder));
            setSelectedId(null);
          }
          setAutoBuild((v) => !v);
        }}
        onShowAllLayers={handleShowAll}
        onResetToShell={handleResetToShell}
      />
      )}

      {/* Mobile Native 4-Tab Bar + Floating Layer Pill */}
      <MobileBottomBar
        viewMode={viewMode}
        activeSheet={mobileSheet}
        selectedOrganelle={selectedOrganelle}
        visibleLayerCount={activeOrganelles.length - hiddenIds.size}
        totalLayerCount={activeOrganelles.length}
        nextOrganelleName={
          nextToAddId ? activeOrganelleMap.get(nextToAddId)?.name ?? null : null
        }
        canRemoveLast={Boolean(lastAddedId)}
        autoBuild={autoBuild}
        tourActive={tourIndex !== null}
        onSetSheet={setMobileSheet}
        onAddNextLayer={handleAddNextLayer}
        onRemoveLastLayer={handleRemoveLastLayer}
        onToggleAutoBuild={() => {
          if (!nextToAddId) {
            setHiddenIds(new Set(activeBuildOrder));
            setSelectedId(null);
          }
          setAutoBuild((v) => !v);
        }}
        onStartTour={startTour}
      />
      <CellPickerModal
        open={cellPickerOpen}
        activeCellId={cellType}
        onSelect={(nextId) => {
          setCellType(nextId);
          setInspectedOrganelleId(null);
          setSelectedSubpartId(null);
          setSelectedId(null);
          setTourIndex(null);
          setMobileSheet('none');
          setHiddenIds(new Set());
          setCutaway(0.55);
          setExplode(0);
          setAutoBuild(false);
          setLiveSim(false);
          if (nextId !== 'animal') {
            setViewMode(nextId === 'fungal' ? 'layers' : 'model');
          }
        }}
        onClose={() => setCellPickerOpen(false)}
      />
    </div>
  );
}

export default App;
