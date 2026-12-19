import {
  Activity,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  RotateCw,
  Scissors,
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
  return (
    <footer className="chrome-bar hidden flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t px-5 py-2 lg:flex">
      {/* Left: 1-by-1 Layer Builder (in Dissect Layers) or Specimen hint */}
      {viewMode === 'layers' ? (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-mono-tech mr-1 text-[11px] font-medium text-stone-600">
            {visibleLayerCount}/{totalLayerCount}
          </span>
          <button
            type="button"
            onClick={onRemoveLastLayer}
            disabled={!canRemoveLast}
            aria-label="Remove last organelle"
            className="btn-press cursor-pointer rounded-lg p-1.5 text-stone-700 hover:bg-stone-900/6 disabled:cursor-not-allowed disabled:opacity-35"
          >
            <Minus className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onAddNextLayer}
            disabled={!nextOrganelleName}
            className="btn-press flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#141a16] px-3 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-[#232d27] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Plus className="h-3.5 w-3.5" />
            <span className="max-w-[160px] truncate">
              {nextOrganelleName ? `Add ${nextOrganelleName}` : 'All added'}
            </span>
          </button>
          <button
            type="button"
            onClick={onToggleAutoBuild}
            aria-label={autoBuild ? 'Pause auto-build' : 'Auto-build one by one'}
            className={`btn-press flex cursor-pointer items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-medium ${
              autoBuild
                ? 'bg-emerald-700 text-white shadow-xs'
                : 'text-[#424d46] hover:bg-[#141a16]/6'
            }`}
          >
            {autoBuild ? (
              <Pause className="h-3.5 w-3.5" />
            ) : (
              <Play className="h-3.5 w-3.5" />
            )}
            <span className="hidden sm:inline">{autoBuild ? 'Pause' : 'Auto'}</span>
          </button>
          <button
            type="button"
            onClick={onShowAllLayers}
            disabled={!nextOrganelleName}
            className="btn-press cursor-pointer rounded-lg px-2 py-1.5 text-xs font-medium text-stone-600 hover:bg-stone-900/6 disabled:cursor-not-allowed disabled:opacity-35"
          >
            All
          </button>
          <button
            type="button"
            onClick={onResetToShell}
            disabled={!canRemoveLast}
            className="btn-press cursor-pointer rounded-lg px-2 py-1.5 text-xs font-medium text-stone-600 hover:bg-stone-900/6 disabled:cursor-not-allowed disabled:opacity-35"
          >
            Shell
          </button>
        </div>
      ) : (
        <div className="hidden text-xs text-stone-500 sm:block">
          Drag to orbit &middot; Scroll to zoom &middot; Switch to{' '}
          <span className="font-medium text-stone-800">Dissect Layers</span> to inspect
          organelles 1-by-1
        </div>
      )}

      {/* Right: Sliders & Viewport Controls */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
        {viewMode === 'layers' && (
          <>
            <label className="flex items-center gap-2 text-xs font-medium text-stone-700">
              <Scissors className="h-3.5 w-3.5 text-stone-500" />
              <span className="hidden md:inline">Cutaway</span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={cutaway}
                onChange={(e) => onCutawayChange(parseFloat(e.target.value))}
                aria-label="Cutaway cross-section"
                className="studio-slider w-16 sm:w-20"
              />
              <span className="font-mono-tech w-7 text-right text-[11px] text-stone-500">
                {Math.round(cutaway * 100)}%
              </span>
            </label>

            <label className="flex items-center gap-2 text-xs font-medium text-stone-700">
              <Sparkles className="h-3.5 w-3.5 text-stone-500" />
              <span className="hidden md:inline">Explode</span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={explode}
                onChange={(e) => onExplodeChange(parseFloat(e.target.value))}
                aria-label="Explode cell layers"
                className="studio-slider w-16 sm:w-20"
              />
              <span className="font-mono-tech w-7 text-right text-[11px] text-stone-500">
                {Math.round(explode * 100)}%
              </span>
            </label>

            <div className="hidden h-4 w-px bg-stone-900/10 sm:block" />

            <button
              type="button"
              onClick={onToggleLabels}
              aria-pressed={showLabels}
              className={`btn-press flex cursor-pointer items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium ${
                showLabels
                  ? 'bg-[#141a16] text-white shadow-xs'
                  : 'text-[#424d46] hover:bg-[#141a16]/6'
              }`}
            >
              <Tag className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Labels</span>
            </button>
          </>
        )}

        <button
          type="button"
          onClick={onToggleLiveSim}
          aria-pressed={liveSim}
          className={`btn-press flex cursor-pointer items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium ${
            liveSim
              ? 'bg-emerald-700 text-white shadow-xs'
              : 'text-[#424d46] hover:bg-[#141a16]/6'
          }`}
        >
          <Activity className="h-3.5 w-3.5" />
          <span>Live Sim</span>
        </button>

        <button
          type="button"
          onClick={onToggleAutoRotate}
          aria-pressed={autoRotate}
          className={`btn-press flex cursor-pointer items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium ${
            autoRotate
              ? 'bg-[#141a16] text-white shadow-xs'
              : 'text-[#424d46] hover:bg-[#141a16]/6'
          }`}
        >
          <RotateCw className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Orbit</span>
        </button>

        <button
          type="button"
          onClick={onResetView}
          className="btn-press flex cursor-pointer items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-900/6"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Reset</span>
        </button>
      </div>
    </footer>
  );
}
