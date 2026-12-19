import { ArrowLeft, Box, Crosshair, Eye, Layers, X } from 'lucide-react';
import type { OrganelleInfo } from '../data/organelles';
import { ORGANELLE_SUBPARTS } from '../data/organelleSubparts';

interface InspectorPanelProps {
  organelle: OrganelleInfo;
  isIsolated: boolean;
  isInspectingModel: boolean;
  selectedSubpartId: string | null;
  onFocus: () => void;
  onToggleIsolate: () => void;
  onExploreModel: () => void;
  onExitExploreModel: () => void;
  onSelectSubpart: (id: string | null) => void;
  onClose: () => void;
}

export function InspectorPanel({
  organelle,
  isIsolated,
  isInspectingModel,
  selectedSubpartId,
  onFocus,
  onToggleIsolate,
  onExploreModel,
  onExitExploreModel,
  onSelectSubpart,
  onClose,
}: InspectorPanelProps) {
  const subparts = ORGANELLE_SUBPARTS[organelle.id] ?? [];
  const activeSubpart = subparts.find((s) => s.id === selectedSubpartId) ?? null;

  return (
    <aside className="chrome-bar animate-panel-in flex max-h-[58vh] w-full flex-col overflow-hidden rounded-t-xl border-t lg:panel-surface lg:h-auto lg:max-h-full lg:w-88 lg:rounded-xl lg:border">
      {/* Header */}
      <div className="flex items-start justify-between gap-3 border-b border-[var(--border-subtle)] px-4 py-3">
        <div className="min-w-0">
          {isInspectingModel && (
            <button
              type="button"
              onClick={onExitExploreModel}
              className="btn-press mb-1.5 inline-flex cursor-pointer items-center gap-1 rounded-md bg-[var(--bg-subtle)] px-2 py-0.5 text-[11px] font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle-hover)]"
            >
              <ArrowLeft className="h-3 w-3" />
              <span>Back to Cell</span>
            </button>
          )}
          <div className="text-[11px] font-semibold text-yellow-500">
            {activeSubpart
              ? `${organelle.name} · Sub-part`
              : isInspectingModel
                ? '3D Organelle Explorer'
                : organelle.category}
          </div>
          <h2 className="mt-0.5 text-base font-bold tracking-tight text-[var(--text-primary)]">
            {activeSubpart ? activeSubpart.name : organelle.name}
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close inspector"
          className="btn-press cursor-pointer rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle-hover)] hover:text-[var(--text-primary)]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Body */}
      <div className="thin-scroll flex-1 space-y-4 overflow-y-auto px-4 py-3.5 text-sm">
        {/* Interactive Sub-parts Selector */}
        {subparts.length > 0 && (
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3">
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-xs font-semibold text-[var(--text-primary)]">
                Sub-parts ({subparts.length})
              </h3>
              {activeSubpart ? (
                <button
                  type="button"
                  onClick={() => onSelectSubpart(null)}
                  className="cursor-pointer text-[11px] font-semibold text-[var(--accent-text)] underline decoration-yellow-400"
                >
                  All overview
                </button>
              ) : (
                <span className="text-[11px] text-[var(--text-muted)]">
                  {isInspectingModel ? 'Tap 3D model or list' : 'Tap to inspect'}
                </span>
              )}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {subparts.map((sp) => {
                const active = sp.id === selectedSubpartId;
                return (
                  <button
                    key={sp.id}
                    type="button"
                    onClick={() => {
                      if (!isInspectingModel) onExploreModel();
                      onSelectSubpart(active ? null : sp.id);
                    }}
                    className={`btn-press cursor-pointer rounded-md border px-2.5 py-1 text-xs font-medium ${
                      active
                        ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)] font-semibold'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-input)] text-[var(--text-secondary)] hover:border-[var(--accent-border)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {sp.name}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Active Sub-part Rich Details OR Parent Organelle Overview */}
        {activeSubpart ? (
          <>
            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2">
                <div className="text-[10px] font-medium text-[var(--text-muted)]">Scale</div>
                <div className="font-mono-tech mt-0.5 text-xs font-medium text-[var(--text-primary)]">
                  {activeSubpart.scale}
                </div>
              </div>
              <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2">
                <div className="text-[10px] font-medium text-[var(--text-muted)]">
                  Composition
                </div>
                <div className="font-mono-tech mt-0.5 text-xs font-medium text-[var(--text-primary)]">
                  {activeSubpart.composition}
                </div>
              </div>
            </div>

            <p className="text-[13px] leading-relaxed text-[var(--text-primary)]">
              {activeSubpart.role}
            </p>

            <div>
              <h3 className="mb-1 text-xs font-semibold text-[var(--text-primary)]">
                Anatomy
              </h3>
              <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                {activeSubpart.structure}
              </p>
            </div>

            <div>
              <h3 className="mb-1.5 text-xs font-semibold text-[var(--text-primary)]">
                Primary functions
              </h3>
              <ul className="space-y-1.5 border-l-2 border-yellow-400/60 pl-3">
                {activeSubpart.functions.map((fn) => (
                  <li key={fn} className="text-xs leading-relaxed text-[var(--text-secondary)]">
                    {fn}
                  </li>
                ))}
              </ul>
            </div>

            <p className="rounded-lg border-l-2 border-yellow-400 bg-[var(--accent-soft)] px-3 py-2 text-xs leading-relaxed text-[var(--text-primary)]">
              {activeSubpart.note}
            </p>
          </>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2">
                <div className="text-[10px] font-medium text-[var(--text-muted)]">Scale</div>
                <div className="font-mono-tech mt-0.5 text-xs font-medium text-[var(--text-primary)]">
                  {organelle.size}
                </div>
              </div>
              <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2">
                <div className="text-[10px] font-medium text-[var(--text-muted)]">
                  Typical count
                </div>
                <div className="font-mono-tech mt-0.5 text-xs font-medium text-[var(--text-primary)]">
                  {organelle.typicalCount}
                </div>
              </div>
            </div>

            <p className="text-[13px] leading-relaxed text-[var(--text-primary)]">
              {organelle.summary}
            </p>

            <div>
              <h3 className="mb-1 text-xs font-semibold text-[var(--text-primary)]">
                Anatomy
              </h3>
              <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                {organelle.structure}
              </p>
            </div>

            <div>
              <h3 className="mb-1.5 text-xs font-semibold text-[var(--text-primary)]">
                Primary functions
              </h3>
              <ul className="space-y-1.5 border-l-2 border-yellow-400/60 pl-3">
                {organelle.functions.map((fn) => (
                  <li key={fn} className="text-xs leading-relaxed text-[var(--text-secondary)]">
                    {fn}
                  </li>
                ))}
              </ul>
            </div>

            <p className="rounded-lg border-l-2 border-yellow-400 bg-[var(--accent-soft)] px-3 py-2 text-xs leading-relaxed text-[var(--text-primary)]">
              {isInspectingModel
                ? 'Drag to orbit around this organelle. Use Shell below to adjust membrane transparency.'
                : organelle.note}
            </p>
          </>
        )}
      </div>

      {/* Actions */}
      <div className="flex flex-col gap-2 border-t border-[var(--border-subtle)] px-4 py-2.5">
        {!isInspectingModel ? (
          <>
            <button
              type="button"
              onClick={onExploreModel}
              className="btn-press flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-[var(--accent)] px-3 py-2 text-xs font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)]"
            >
              <Box className="h-3.5 w-3.5" />
              <span>Open in Organelle Lab</span>
            </button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onFocus}
                className="btn-press flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-[var(--btn-solid-bg)] px-3 py-2 text-xs font-semibold text-[var(--btn-solid-text)] hover:bg-[var(--btn-solid-hover)]"
              >
                <Crosshair className="h-3.5 w-3.5" />
                <span>Focus</span>
              </button>
              <button
                type="button"
                onClick={onToggleIsolate}
                className={`btn-press flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold ${
                  isIsolated
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle-hover)] hover:text-[var(--text-primary)]'
                }`}
              >
                {isIsolated ? (
                  <>
                    <Eye className="h-3.5 w-3.5" />
                    <span>Show all</span>
                  </>
                ) : (
                  <>
                    <Layers className="h-3.5 w-3.5" />
                    <span>Isolate</span>
                  </>
                )}
              </button>
            </div>
          </>
        ) : (
          <button
            type="button"
            onClick={onExitExploreModel}
            className="btn-press flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-[var(--btn-solid-bg)] px-3 py-2 text-xs font-semibold text-[var(--btn-solid-text)] hover:bg-[var(--btn-solid-hover)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Full Cell</span>
          </button>
        )}
      </div>
    </aside>
  );
}
