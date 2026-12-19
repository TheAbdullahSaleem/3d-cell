import { useEffect, useRef, useState } from 'react';
import {
  Activity,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  RotateCw,
  Scissors,
  SlidersHorizontal,
  Sparkles,
  Tag,
} from 'lucide-react';
import type { ViewMode } from './CellCanvas';

interface ControlDockProps {
  viewMode: ViewMode;
  cutaway: number;
  explode: number;
  showLabels: boolean;
  autoRotate: boolean;
  liveSim: boolean;
  visibleLayerCount: number;
  totalLayerCount: number;
  nextOrganelleName: string | null;
  canRemoveLast: boolean;
  autoBuild: boolean;
  onCutawayChange: (v: number) => void;
  onExplodeChange: (v: number) => void;
  onToggleLabels: () => void;
  onToggleAutoRotate: () => void;
  onToggleLiveSim: () => void;
  onResetView: () => void;
  onAddNextLayer: () => void;
  onRemoveLastLayer: () => void;
  onToggleAutoBuild: () => void;
  onShowAllLayers: () => void;
  onResetToShell: () => void;
}

export function ControlDock({
  viewMode,
  cutaway,
  explode,
  showLabels,
  autoRotate,
  liveSim,
  visibleLayerCount,
  totalLayerCount,
  nextOrganelleName,
  canRemoveLast,
  autoBuild,
  onCutawayChange,
  onExplodeChange,
  onToggleLabels,
  onToggleAutoRotate,
  onToggleLiveSim,
  onResetView,
  onAddNextLayer,
  onRemoveLastLayer,
  onToggleAutoBuild,
  onShowAllLayers,
  onResetToShell,
}: ControlDockProps) {
  const [adjustOpen, setAdjustOpen] = useState(false);
  const dockRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!adjustOpen) return;
    const onDown = (e: PointerEvent) => {
      if (dockRef.current && !dockRef.current.contains(e.target as Node)) {
        setAdjustOpen(false);
      }
    };
    window.addEventListener('pointerdown', onDown);
    return () => window.removeEventListener('pointerdown', onDown);
  }, [adjustOpen]);

  return (
    <div
      ref={dockRef}
      className="relative hidden flex-col items-center lg:flex"
    >
      {/* Floating Adjust Popover (Cutaway, Explode, Labels, Orbit, Shell, Reset) */}
      {adjustOpen && (
        <div className="panel-surface animate-panel-in mb-2.5 w-76 rounded-2xl p-3.5">
          <div className="mb-2.5 flex items-center justify-between">
            <span className="text-xs font-semibold text-stone-900">
              Viewport &amp; Dissection
            </span>
            <button
              type="button"
              onClick={onResetView}
              className="btn-press flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-stone-600 hover:bg-stone-900/6 hover:text-stone-900"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Reset all</span>
            </button>
          </div>

          {viewMode === 'layers' && (
            <div className="mb-3 space-y-2.5 border-b border-stone-900/8 pb-3">
              <label className="flex items-center justify-between gap-2 text-xs font-medium text-stone-700">
                <span className="flex items-center gap-1.5">
                  <Scissors className="h-3.5 w-3.5 text-stone-500" />
                  Cutaway
                </span>
                <div className="flex items-center gap-2">
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.01}
                    value={cutaway}
                    onChange={(e) => onCutawayChange(parseFloat(e.target.value))}
                    aria-label="Cutaway cross-section"
                    className="studio-slider w-24"
                  />
                  <span className="font-mono-tech w-8 text-right text-[11px] text-stone-500">
                    {Math.round(cutaway * 100)}%
                  </span>
                </div>
              </label>

              <label className="flex items-center justify-between gap-2 text-xs font-medium text-stone-700">
                <span className="flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5 text-stone-500" />
                  Explode
                </span>
                <div className="flex items-center gap-2">
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.01}
                    value={explode}
                    onChange={(e) => onExplodeChange(parseFloat(e.target.value))}
                    aria-label="Explode cell layers"
                    className="studio-slider w-24"
                  />
                  <span className="font-mono-tech w-8 text-right text-[11px] text-stone-500">
                    {Math.round(explode * 100)}%
                  </span>
                </div>
              </label>
            </div>
          )}

          <div className="grid grid-cols-2 gap-1.5">
            {viewMode === 'layers' && (
              <button
                type="button"
                onClick={onToggleLabels}
                aria-pressed={showLabels}
                className={`btn-press flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border py-1.5 text-xs font-medium ${
                  showLabels
                    ? 'border-stone-900 bg-stone-900 text-white'
                    : 'border-stone-900/10 bg-white text-stone-700 hover:bg-stone-50'
                }`}
              >
                <Tag className="h-3.5 w-3.5" />
                <span>All Labels</span>
              </button>
            )}

            <button
              type="button"
              onClick={onToggleAutoRotate}
              aria-pressed={autoRotate}
              className={`btn-press flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border py-1.5 text-xs font-medium ${
                autoRotate
                  ? 'border-stone-900 bg-stone-900 text-white'
                  : 'border-stone-900/10 bg-white text-stone-700 hover:bg-stone-50'
              }`}
            >
              <RotateCw className="h-3.5 w-3.5" />
              <span>Auto-Orbit</span>
            </button>

            {viewMode === 'layers' && (
              <>
                <button
                  type="button"
                  onClick={onShowAllLayers}
                  disabled={!nextOrganelleName}
                  className="btn-press cursor-pointer rounded-xl border border-stone-900/10 bg-white py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50 disabled:opacity-40"
                >
                  Show all 14
                </button>
                <button
                  type="button"
                  onClick={onResetToShell}
                  disabled={!canRemoveLast}
                  className="btn-press cursor-pointer rounded-xl border border-stone-900/10 bg-white py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50 disabled:opacity-40"
                >
                  Shell only
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Compact Floating Bottom Pill */}
      <div className="panel-surface flex items-center gap-1.5 rounded-2xl px-2.5 py-1.5">
        {viewMode === 'layers' ? (
          <>
            <span className="font-mono-tech px-2 text-[11px] font-medium text-stone-500">
              {visibleLayerCount}/{totalLayerCount}
            </span>
            <button
              type="button"
              onClick={onRemoveLastLayer}
              disabled={!canRemoveLast}
              aria-label="Remove last organelle"
              className="btn-press cursor-pointer rounded-xl p-1.5 text-stone-700 hover:bg-stone-900/6 disabled:opacity-35"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={onAddNextLayer}
              disabled={!nextOrganelleName}
              className="btn-press flex cursor-pointer items-center gap-1.5 rounded-xl bg-stone-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-stone-800 disabled:opacity-40"
            >
              <Plus className="h-3.5 w-3.5" />
              <span className="max-w-[170px] truncate">
                {nextOrganelleName ? `Add ${nextOrganelleName}` : 'All added'}
              </span>
            </button>
            <button
              type="button"
              onClick={onToggleAutoBuild}
              aria-label={autoBuild ? 'Pause auto-build' : 'Auto-build'}
              className={`btn-press flex cursor-pointer items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-medium ${
                autoBuild
                  ? 'bg-amber-700 text-white'
                  : 'text-stone-700 hover:bg-stone-900/6'
              }`}
            >
              {autoBuild ? (
                <Pause className="h-3.5 w-3.5" />
              ) : (
                <Play className="h-3.5 w-3.5" />
              )}
              <span>{autoBuild ? 'Pause' : 'Auto'}</span>
            </button>

            <div className="mx-0.5 h-4 w-px bg-stone-900/10" />

            <button
              type="button"
              onClick={onToggleLiveSim}
              aria-pressed={liveSim}
              className={`btn-press flex cursor-pointer items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium ${
                liveSim
                  ? 'bg-amber-700 text-white'
                  : 'text-stone-700 hover:bg-stone-900/6'
              }`}
            >
              <Activity className="h-3.5 w-3.5" />
              <span>Live Sim</span>
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={onToggleAutoRotate}
              aria-pressed={autoRotate}
              className={`btn-press flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium ${
                autoRotate
                  ? 'bg-stone-900 text-white'
                  : 'text-stone-700 hover:bg-stone-900/6'
              }`}
            >
              <RotateCw className="h-3.5 w-3.5" />
              <span>Auto-Orbit</span>
            </button>
            <button
              type="button"
              onClick={onResetView}
              className="btn-press flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-900/6"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset</span>
            </button>
          </>
        )}

        {viewMode === 'layers' && (
          <button
            type="button"
            onClick={() => setAdjustOpen((v) => !v)}
            aria-expanded={adjustOpen}
            className={`btn-press flex cursor-pointer items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium ${
              adjustOpen
                ? 'bg-stone-900 text-white'
                : 'text-stone-700 hover:bg-stone-900/6'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Adjust</span>
          </button>
        )}
      </div>
    </div>
  );
}
