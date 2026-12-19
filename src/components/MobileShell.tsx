import { Activity, Compass, Layers, ListTree, Minus, Play, Pause, Plus, RotateCcw, RotateCw, Scissors, SlidersHorizontal, Sparkles, Tag, Info, X } from 'lucide-react';
import type { OrganelleInfo } from '../data/organelles';
import type { ViewMode } from './CellCanvas';

export type MobileSheet = 'none' | 'structures' | 'info' | 'controls';

interface MobileBarProps {
  viewMode: ViewMode;
  activeSheet: MobileSheet;
  selectedOrganelle: OrganelleInfo | null;
  visibleLayerCount: number;
  totalLayerCount: number;
  nextOrganelleName: string | null;
  canRemoveLast: boolean;
  autoBuild: boolean;
  tourActive: boolean;
  onSetSheet: (sheet: MobileSheet) => void;
  onAddNextLayer: () => void;
  onRemoveLastLayer: () => void;
  onToggleAutoBuild: () => void;
  onStartTour: () => void;
}

export function MobileBottomBar({
  viewMode,
  activeSheet,
  selectedOrganelle,
  visibleLayerCount,
  totalLayerCount,
  nextOrganelleName,
  canRemoveLast,
  autoBuild,
  tourActive,
  onSetSheet,
  onAddNextLayer,
  onRemoveLastLayer,
  onToggleAutoBuild,
  onStartTour,
}: MobileBarProps) {
  return (
    <div className="z-30 flex flex-col lg:hidden">
      {/* Compact 1-by-1 layer stepper module in Dissect Layers when no sheet is blocking */}
      {viewMode === 'layers' && activeSheet === 'none' && (
        <div className="pointer-events-none flex justify-center px-3 pb-2.5">
          <div className="panel-surface pointer-events-auto flex items-center gap-1 rounded-xl px-2 py-1">
            <span className="font-mono-tech pl-2 pr-1 text-[11px] font-medium text-[var(--text-secondary)]">
              {visibleLayerCount}/{totalLayerCount}
            </span>
            <button
              type="button"
              onClick={onRemoveLastLayer}
              disabled={!canRemoveLast}
              aria-label="Remove last organelle"
              className="btn-press cursor-pointer rounded-lg p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle-hover)] disabled:opacity-35"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={onAddNextLayer}
              disabled={!nextOrganelleName}
              className="btn-press flex cursor-pointer items-center gap-1 rounded-lg bg-[var(--btn-solid-bg)] px-3 py-1.5 text-xs font-semibold text-[var(--btn-solid-text)] disabled:opacity-40"
            >
              <Plus className="h-3.5 w-3.5" />
              <span className="max-w-[140px] truncate">
                {nextOrganelleName ?? 'All added'}
              </span>
            </button>
            <button
              type="button"
              onClick={onToggleAutoBuild}
              aria-label={autoBuild ? 'Pause auto-build' : 'Auto-build'}
              className={`btn-press cursor-pointer rounded-lg p-1.5 ${
                autoBuild
                  ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle-hover)]'
              }`}
            >
              {autoBuild ? (
                <Pause className="h-3.5 w-3.5" />
              ) : (
                <Play className="h-3.5 w-3.5" />
              )}
            </button>
          </div>
        </div>
      )}

      {/* 4-Tab Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="chrome-bar grid grid-cols-4 border-t px-1 py-1"
      >
        <button
          type="button"
          onClick={() =>
            onSetSheet(activeSheet === 'structures' ? 'none' : 'structures')
          }
          className={`btn-press flex cursor-pointer flex-col items-center justify-center gap-0.5 rounded-lg py-1.5 text-[11px] font-medium ${
            activeSheet === 'structures'
              ? 'bg-[var(--bg-subtle-hover)] text-[var(--text-primary)]'
              : 'text-[var(--text-secondary)]'
          }`}
        >
          <ListTree className="h-4 w-4" />
          <span>Structures</span>
        </button>

        <button
          type="button"
          onClick={() => onSetSheet(activeSheet === 'info' ? 'none' : 'info')}
          className={`btn-press flex cursor-pointer flex-col items-center justify-center gap-0.5 rounded-lg py-1.5 text-[11px] font-medium ${
            activeSheet === 'info'
              ? 'bg-[var(--bg-subtle-hover)] text-[var(--text-primary)]'
              : selectedOrganelle
                ? 'text-yellow-500'
                : 'text-[var(--text-secondary)]'
          }`}
        >
          <Info className="h-4 w-4" />
          <span className="max-w-[72px] truncate">
            {selectedOrganelle ? 'Details' : 'Info'}
          </span>
        </button>

        <button
          type="button"
          onClick={() =>
            onSetSheet(activeSheet === 'controls' ? 'none' : 'controls')
          }
          className={`btn-press flex cursor-pointer flex-col items-center justify-center gap-0.5 rounded-lg py-1.5 text-[11px] font-medium ${
            activeSheet === 'controls'
              ? 'bg-[var(--bg-subtle-hover)] text-[var(--text-primary)]'
              : 'text-[var(--text-secondary)]'
          }`}
        >
          <SlidersHorizontal className="h-4 w-4" />
          <span>Controls</span>
        </button>

        <button
          type="button"
          onClick={onStartTour}
          className={`btn-press flex cursor-pointer flex-col items-center justify-center gap-0.5 rounded-lg py-1.5 text-[11px] font-medium ${
            tourActive ? 'bg-[var(--accent-soft)] text-[var(--accent-text)]' : 'text-[var(--text-secondary)]'
          }`}
        >
          <Compass className="h-4 w-4" />
          <span>Tour</span>
        </button>
      </nav>
    </div>
  );
}

interface MobileControlsSheetProps {
  viewMode: ViewMode;
  cutaway: number;
  explode: number;
  showLabels: boolean;
  autoRotate: boolean;
  liveSim: boolean;
  canAddAll: boolean;
  canResetShell: boolean;
  onCutawayChange: (v: number) => void;
  onExplodeChange: (v: number) => void;
  onToggleLabels: () => void;
  onToggleAutoRotate: () => void;
  onToggleLiveSim: () => void;
  onShowAllLayers: () => void;
  onResetToShell: () => void;
  onResetView: () => void;
  onClose: () => void;
}

export function MobileControlsSheet({
  viewMode,
  cutaway,
  explode,
  showLabels,
  autoRotate,
  liveSim,
  canAddAll,
  canResetShell,
  onCutawayChange,
  onExplodeChange,
  onToggleLabels,
  onToggleAutoRotate,
  onToggleLiveSim,
  onShowAllLayers,
  onResetToShell,
  onResetView,
  onClose,
}: MobileControlsSheetProps) {
  return (
    <div className="chrome-bar animate-panel-in flex flex-col gap-4 rounded-t-xl border-t px-4 pb-5 pt-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-[var(--text-primary)]">
          View Controls
        </span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close controls"
          className="btn-press cursor-pointer rounded-lg p-1 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle-hover)]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {viewMode === 'layers' && (
        <div className="space-y-3">
          <label className="flex items-center justify-between gap-3 text-xs font-medium text-[var(--text-primary)]">
            <span className="flex items-center gap-2">
              <Scissors className="h-4 w-4 text-[var(--text-muted)]" />
              Cutaway
            </span>
            <div className="flex items-center gap-2.5">
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={cutaway}
                onChange={(e) => onCutawayChange(parseFloat(e.target.value))}
                className="studio-slider w-36"
              />
              <span className="font-mono-tech w-9 text-right text-[11px] text-[var(--text-secondary)]">
                {Math.round(cutaway * 100)}%
              </span>
            </div>
          </label>

          <label className="flex items-center justify-between gap-3 text-xs font-medium text-[var(--text-primary)]">
            <span className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[var(--text-muted)]" />
              Explode
            </span>
            <div className="flex items-center gap-2.5">
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={explode}
                onChange={(e) => onExplodeChange(parseFloat(e.target.value))}
                className="studio-slider w-36"
              />
              <span className="font-mono-tech w-9 text-right text-[11px] text-[var(--text-secondary)]">
                {Math.round(explode * 100)}%
              </span>
            </div>
          </label>
        </div>
      )}

      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={onToggleLiveSim}
          className={`btn-press flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border py-2.5 text-xs font-semibold ${
            liveSim
              ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]'
              : 'border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-primary)]'
          }`}
        >
          <Activity className="h-3.5 w-3.5" />
          <span>{liveSim ? 'Live Sim: On' : 'Live Sim'}</span>
        </button>

        <button
          type="button"
          onClick={onToggleAutoRotate}
          className={`btn-press flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border py-2.5 text-xs font-semibold ${
            autoRotate
              ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]'
              : 'border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]'
          }`}
        >
          <RotateCw className="h-3.5 w-3.5" />
          <span>Orbit</span>
        </button>

        {viewMode === 'layers' && (
          <button
            type="button"
            onClick={onToggleLabels}
            className={`btn-press flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border py-2.5 text-xs font-semibold ${
              showLabels
                ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]'
                : 'border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]'
            }`}
          >
            <Tag className="h-3.5 w-3.5" />
            <span>Labels</span>
          </button>
        )}

        <button
          type="button"
          onClick={onResetView}
          className="btn-press flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] py-2.5 text-xs font-medium text-[var(--text-secondary)]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Reset</span>
        </button>
      </div>

      {viewMode === 'layers' && (
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onShowAllLayers}
            disabled={!canAddAll}
            className="btn-press flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] py-2 text-xs font-medium text-[var(--text-secondary)] disabled:opacity-40"
          >
            <Layers className="h-3.5 w-3.5" />
            <span>Show all layers</span>
          </button>
          <button
            type="button"
            onClick={onResetToShell}
            disabled={!canResetShell}
            className="btn-press cursor-pointer rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] py-2 text-xs font-medium text-[var(--text-secondary)] disabled:opacity-40"
          >
            Reset to shell
          </button>
        </div>
      )}
    </div>
  );
}
