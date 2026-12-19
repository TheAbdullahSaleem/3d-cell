import { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Box, ChevronLeft, ChevronRight, Compass, PanelLeft, X } from 'lucide-react';
import type { FocusRequest, ViewMode } from './components/CellCanvas';

const CellCanvas = lazy(() =>
  import('./components/CellCanvas').then((m) => ({ default: m.CellCanvas }))
);
const OrganelleViewer = lazy(() =>
  import('./components/OrganelleViewer').then((m) => ({ default: m.OrganelleViewer }))
);
import { ControlDock } from './components/ControlDock';
import { InspectorPanel } from './components/InspectorPanel';
import {
  MobileBottomBar,
  MobileControlsSheet,
  type MobileSheet,
} from './components/MobileShell';
import { OrganelleSidebar } from './components/OrganelleSidebar';
import { ORGANELLES, ORGANELLE_MAP } from './data/organelles';

const SHELL_IDS = new Set(['plasma-membrane', 'cytoplasm']);
const BUILD_ORDER = ORGANELLES.filter((o) => !SHELL_IDS.has(o.id)).map((o) => o.id);

export function App() {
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

  const selectedOrganelle = useMemo(
    () => (selectedId ? ORGANELLE_MAP.get(selectedId) ?? null : null),
    [selectedId]
  );

  const isIsolated = useMemo(() => {
    if (!selectedId) return false;
    return hiddenIds.size === ORGANELLES.length - 1 && !hiddenIds.has(selectedId);
  }, [hiddenIds, selectedId]);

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
        setViewMode('layers');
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
    setHiddenIds(new Set(BUILD_ORDER));
    setSelectedId(null);
  }, []);

  const nextToAddId = useMemo(
    () => BUILD_ORDER.find((id) => hiddenIds.has(id)) ?? null,
    [hiddenIds]
  );

  const lastAddedId = useMemo(() => {
    for (let i = BUILD_ORDER.length - 1; i >= 0; i--) {
      if (!hiddenIds.has(BUILD_ORDER[i])) return BUILD_ORDER[i];
    }
    return null;
  }, [hiddenIds]);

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
        new Set(ORGANELLES.filter((o) => o.id !== selectedId).map((o) => o.id))
      );
      flyTo(selectedId);
    }
  }, [isIsolated, selectedId, flyTo]);

  const handleResetView = useCallback(() => {
    setAutoBuild(false);
    setLiveSim(false);
    setInspectedOrganelleId(null);
    setSelectedSubpartId(null);
    setHiddenIds(viewMode === 'layers' ? new Set(BUILD_ORDER) : new Set());
    setCutaway(0.62);
    setExplode(0);
    setAutoRotate(false);
    setTourIndex(null);
    setSelectedId(null);
    setMobileSheet('none');
    flyTo(null);
  }, [flyTo, viewMode]);

  const handleToggleLiveSim = useCallback(() => {
    setLiveSim((prev) => {
      const next = !prev;
      if (next) {
        setViewMode('layers');
        setHiddenIds((cur) => (cur.size >= BUILD_ORDER.length ? new Set() : cur));
      }
      return next;
    });
  }, []);

  const startTour = useCallback(() => {
    setViewMode('layers');
    setHiddenIds(new Set());
    setCutaway(0.68);
    setExplode(0);
    setAutoRotate(false);
    setTourIndex(0);
    setMobileSheet('none');
    const first = ORGANELLES[0];
    setSelectedId(first.id);
    flyTo(first.id);
  }, [flyTo]);

  const stepTour = useCallback(
    (delta: number) => {
      if (tourIndex === null) return;
      const nextIdx = (tourIndex + delta + ORGANELLES.length) % ORGANELLES.length;
      setTourIndex(nextIdx);
      const org = ORGANELLES[nextIdx];
      setSelectedId(org.id);
      flyTo(org.id);
    },
    [tourIndex, flyTo]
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
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[#eceee9]">
      {/* Unified Top Bar */}
      <header className="chrome-bar z-30 flex h-13 shrink-0 items-center justify-between gap-2 border-b px-3 sm:px-4">
        <div className="flex items-center gap-2.5">
          {!sidebarOpen && (
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open structures panel"
              className="btn-press hidden cursor-pointer rounded-xl p-1.5 text-[#424d46] hover:bg-[#141a16]/6 hover:text-[#141a16] lg:inline-flex"
            >
              <PanelLeft className="h-4 w-4" />
            </button>
          )}
          <div className="flex items-center gap-2.5">
            {/* Custom CytoLab Cell Specimen Logo */}
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-emerald-700/20 bg-emerald-700/10 shadow-2xs">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                className="h-4.5 w-4.5 text-emerald-800"
                aria-hidden="true"
              >
                <path
                  d="M12 2.75C7.1 2.75 3.25 6.4 3.25 11.4c0 5.1 3.7 9.85 8.95 9.85 5.1 0 8.55-3.95 8.55-8.95 0-4.8-3.65-9.55-8.75-9.55Z"
                  stroke="currentColor"
                  strokeWidth="1.75"
                />
                <circle
                  cx="11.2"
                  cy="11.8"
                  r="3.2"
                  fill="currentColor"
                  fillOpacity="0.16"
                  stroke="currentColor"
                  strokeWidth="1.5"
                />
                <circle cx="11.2" cy="11.8" r="1.15" fill="currentColor" />
                <path
                  d="M16.2 8.2c.7.9.9 2 .4 3"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
              </svg>
            </div>
            <div className="flex flex-col leading-none">
              <span className="text-sm font-bold tracking-tight text-[#141a16]">
                CytoLab
              </span>
              <span className="font-mono-tech mt-0.5 hidden text-[10px] text-[#525d55] sm:inline">
                Animal Cell &middot; 20 &mu;m
              </span>
            </div>
          </div>
        </div>

        {/* Mode Switch or Back to Cell when inspecting an organelle */}
        {inspectedOrganelleId ? (
          <button
            type="button"
            onClick={() => {
              setInspectedOrganelleId(null);
              setSelectedSubpartId(null);
            }}
            className="btn-press flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#141a16] px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-[#232d27]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Cell</span>
          </button>
        ) : (
          <div
            role="group"
            aria-label="3D view mode"
            className="flex items-center rounded-xl border border-[#141a16]/8 bg-[#141a16]/[0.04] p-0.5"
          >
            <button
              type="button"
              onClick={() => {
                setAutoBuild(false);
                setViewMode('model');
              }}
              className={`btn-press cursor-pointer rounded-lg px-3 py-1 text-xs font-semibold ${
                viewMode === 'model'
                  ? 'bg-white text-[#141a16] shadow-xs'
                  : 'text-[#525d55] hover:text-[#141a16]'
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
              className={`btn-press cursor-pointer rounded-lg px-3 py-1 text-xs font-semibold ${
                viewMode === 'layers'
                  ? 'bg-white text-[#141a16] shadow-xs'
                  : 'text-[#525d55] hover:text-[#141a16]'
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
              className="btn-press cursor-pointer rounded-lg px-3 py-1 text-xs font-semibold text-emerald-800 hover:bg-emerald-700/10"
            >
              <span className="sm:hidden">Lab</span>
              <span className="hidden sm:inline">Organelle Lab</span>
            </button>
          </div>
        )}

        {/* Right: Desktop Tour (or active tour stepper on all screens) */}
        <div className="flex items-center">
          {tourIndex === null ? (
            <button
              type="button"
              onClick={startTour}
              className="btn-press hidden cursor-pointer items-center gap-1.5 rounded-xl border border-[#141a16]/12 bg-white px-3 py-1.5 text-xs font-semibold text-[#141a16] shadow-2xs hover:border-emerald-700/30 hover:bg-emerald-50/40 lg:flex"
            >
              <Compass className="h-3.5 w-3.5 text-emerald-700" />
              <span>Guided Tour</span>
            </button>
          ) : (
            <div className="flex items-center gap-0.5 rounded-xl border border-[#141a16]/12 bg-white px-1.5 py-0.5 shadow-2xs">
              <button
                type="button"
                onClick={() => stepTour(-1)}
                aria-label="Previous organelle in tour"
                className="btn-press cursor-pointer rounded-lg p-1 text-[#424d46] hover:bg-[#141a16]/6"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <span className="font-mono-tech px-1.5 text-[11px] font-medium text-[#141a16]">
                {tourIndex + 1}/{ORGANELLES.length}
              </span>
              <button
                type="button"
                onClick={() => stepTour(1)}
                aria-label="Next organelle in tour"
                className="btn-press cursor-pointer rounded-lg p-1 text-[#424d46] hover:bg-[#141a16]/6"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setTourIndex(null)}
                aria-label="Exit guided tour"
                className="btn-press cursor-pointer rounded-lg p-1 text-[#525d55] hover:bg-[#141a16]/6 hover:text-[#141a16]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Main Workspace */}
      <div className="relative flex min-h-0 flex-1">
        {/* Desktop Left Rail */}
        <div className="hidden lg:block">
          <OrganelleSidebar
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

        {/* Center 3D Viewport: Cell Viewer OR Dedicated Organelle Viewer */}
        <main className="relative min-w-0 flex-1">
          <Suspense
            fallback={
              <div className="flex h-full w-full items-center justify-center text-xs font-medium text-stone-500">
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

          {/* Quick-open pill when an organelle is selected in Dissect Layers */}
          {!inspectedOrganelleId && selectedOrganelle && (
            <div
              className={`pointer-events-none absolute inset-x-0 z-10 flex justify-center px-3 ${
                liveSim ? 'top-12' : 'top-3'
              }`}
            >
              <button
                type="button"
                onClick={() => {
                  setInspectedOrganelleId(selectedOrganelle.id);
                  setSelectedSubpartId(null);
                  setMobileSheet('none');
                }}
                className="panel-surface btn-press pointer-events-auto flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold text-[#141a16] hover:border-emerald-700/35 hover:bg-white"
              >
                <Box className="h-3.5 w-3.5 text-emerald-700" />
                <span>Open {selectedOrganelle.name} in Organelle Lab</span>
              </button>
            </div>
          )}
        </main>

        {/* Desktop Right Inspector */}
        {selectedOrganelle && (
          <div className="hidden lg:block">
            <InspectorPanel
              organelle={selectedOrganelle}
              isIsolated={isIsolated}
              isInspectingModel={inspectedOrganelleId === selectedOrganelle.id}
              selectedSubpartId={selectedSubpartId}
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
        )}

        {/* Mobile Bottom Sheet Host (only one sheet open at a time, never overlaps) */}
        {mobileSheet !== 'none' && (
          <div className="absolute inset-x-0 bottom-0 z-20 lg:hidden">
            {mobileSheet === 'structures' && (
              <OrganelleSidebar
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
                <div className="chrome-bar animate-panel-in flex flex-col gap-3 rounded-t-2xl border-t px-4 py-5 text-center">
                  <p className="text-xs font-medium text-stone-700">
                    No organelle selected yet. Tap a structure in{' '}
                    <button
                      type="button"
                      onClick={() => setMobileSheet('structures')}
                      className="font-semibold text-amber-800 underline"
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
      {!inspectedOrganelleId && (
        <ControlDock
        viewMode={viewMode}
        cutaway={cutaway}
        explode={explode}
        showLabels={showLabels}
        autoRotate={autoRotate}
        liveSim={liveSim}
        visibleLayerCount={ORGANELLES.length - hiddenIds.size}
        totalLayerCount={ORGANELLES.length}
        nextOrganelleName={
          nextToAddId ? ORGANELLE_MAP.get(nextToAddId)?.name ?? null : null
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
          setViewMode('layers');
          setShowLabels((v) => !v);
        }}
        onToggleAutoRotate={() => setAutoRotate((v) => !v)}
        onToggleLiveSim={handleToggleLiveSim}
        onResetView={handleResetView}
        onAddNextLayer={handleAddNextLayer}
        onRemoveLastLayer={handleRemoveLastLayer}
        onToggleAutoBuild={() => {
          if (!nextToAddId) {
            setHiddenIds(new Set(BUILD_ORDER));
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
        visibleLayerCount={ORGANELLES.length - hiddenIds.size}
        totalLayerCount={ORGANELLES.length}
        nextOrganelleName={
          nextToAddId ? ORGANELLE_MAP.get(nextToAddId)?.name ?? null : null
        }
        canRemoveLast={Boolean(lastAddedId)}
        autoBuild={autoBuild}
        tourActive={tourIndex !== null}
        onSetSheet={setMobileSheet}
        onAddNextLayer={handleAddNextLayer}
        onRemoveLastLayer={handleRemoveLastLayer}
        onToggleAutoBuild={() => {
          if (!nextToAddId) {
            setHiddenIds(new Set(BUILD_ORDER));
            setSelectedId(null);
          }
          setAutoBuild((v) => !v);
        }}
        onStartTour={startTour}
      />
    </div>
  );
}

export default App;
