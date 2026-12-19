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
      <div className="flex items-start justify-between gap-3 border-b border-white/10 px-4 py-3">
        <div className="min-w-0">
          {isInspectingModel && (
            <button
              type="button"
              onClick={onExitExploreModel}
              className="btn-press mb-1.5 inline-flex cursor-pointer items-center gap-1 rounded-md bg-white/8 px-2 py-0.5 text-[11px] font-semibold text-zinc-200 hover:bg-white/14"
            >
              <ArrowLeft className="h-3 w-3" />
              <span>Back to Cell</span>
            </button>
          )}
          <div className="text-[11px] font-medium text-[#f29179]">
            {activeSubpart
              ? `${organelle.name} · Sub-part`
              : isInspectingModel
                ? '3D Organelle Explorer'
                : organelle.category}
          </div>
          <h2 className="mt-0.5 text-base font-bold tracking-tight text-zinc-100">
            {activeSubpart ? activeSubpart.name : organelle.name}
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close inspector"
          className="btn-press cursor-pointer rounded-lg p-1.5 text-zinc-400 hover:bg-white/10 hover:text-zinc-100"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Body */}
      <div className="thin-scroll flex-1 space-y-4 overflow-y-auto px-4 py-3.5 text-sm">
        {/* Interactive Sub-parts Selector */}
        {subparts.length > 0 && (
          <div className="rounded-lg border border-white/10 bg-white/4 p-3">
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-xs font-semibold text-zinc-100">
                Sub-parts ({subparts.length})
              </h3>
              {activeSubpart ? (
                <button
                  type="button"
                  onClick={() => onSelectSubpart(null)}
                  className="cursor-pointer text-[11px] font-medium text-[#f29179] hover:underline"
                >
                  All overview
                </button>
              ) : (
                <span className="text-[11px] text-zinc-400">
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
                        ? 'border-[#e86f52] bg-[#e86f52] text-white'
                        : 'border-white/10 bg-white/5 text-zinc-300 hover:border-[#e86f52]/50 hover:text-zinc-100'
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
              <div className="rounded-lg border border-white/10 bg-white/4 px-3 py-2">
                <div className="text-[10px] font-medium text-zinc-500">Scale</div>
                <div className="font-mono-tech mt-0.5 text-xs font-medium text-zinc-100">
                  {activeSubpart.scale}
                </div>
              </div>
              <div className="rounded-lg border border-white/10 bg-white/4 px-3 py-2">
                <div className="text-[10px] font-medium text-zinc-500">
                  Composition
                </div>
                <div className="font-mono-tech mt-0.5 text-xs font-medium text-zinc-100">
                  {activeSubpart.composition}
                </div>
              </div>
            </div>

            <p className="text-[13px] leading-relaxed text-zinc-200">
              {activeSubpart.role}
            </p>

            <div>
              <h3 className="mb-1 text-xs font-semibold text-zinc-100">
                Anatomy
              </h3>
              <p className="text-xs leading-relaxed text-zinc-400">
                {activeSubpart.structure}
              </p>
            </div>

            <div>
              <h3 className="mb-1.5 text-xs font-semibold text-zinc-100">
                Primary functions
              </h3>
              <ul className="space-y-1.5 border-l-2 border-[#e86f52]/40 pl-3">
                {activeSubpart.functions.map((fn) => (
                  <li key={fn} className="text-xs leading-relaxed text-zinc-400">
                    {fn}
                  </li>
                ))}
              </ul>
            </div>

            <p className="rounded-lg border-l-2 border-[#e86f52] bg-[#e86f52]/10 px-3 py-2 text-xs leading-relaxed text-zinc-300">
              {activeSubpart.note}
            </p>
          </>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-lg border border-white/10 bg-white/4 px-3 py-2">
                <div className="text-[10px] font-medium text-zinc-500">Scale</div>
                <div className="font-mono-tech mt-0.5 text-xs font-medium text-zinc-100">
                  {organelle.size}
                </div>
              </div>
              <div className="rounded-lg border border-white/10 bg-white/4 px-3 py-2">
                <div className="text-[10px] font-medium text-zinc-500">
                  Typical count
                </div>
                <div className="font-mono-tech mt-0.5 text-xs font-medium text-zinc-100">
                  {organelle.typicalCount}
                </div>
              </div>
            </div>

            <p className="text-[13px] leading-relaxed text-zinc-200">
              {organelle.summary}
            </p>

            <div>
              <h3 className="mb-1 text-xs font-semibold text-zinc-100">
                Anatomy
              </h3>
              <p className="text-xs leading-relaxed text-zinc-400">
                {organelle.structure}
              </p>
            </div>

            <div>
              <h3 className="mb-1.5 text-xs font-semibold text-zinc-100">
                Primary functions
              </h3>
              <ul className="space-y-1.5 border-l-2 border-[#e86f52]/40 pl-3">
                {organelle.functions.map((fn) => (
                  <li key={fn} className="text-xs leading-relaxed text-zinc-400">
                    {fn}
                  </li>
                ))}
              </ul>
            </div>

            <p className="rounded-lg border-l-2 border-[#e86f52] bg-[#e86f52]/10 px-3 py-2 text-xs leading-relaxed text-zinc-300">
              {isInspectingModel
                ? 'Drag to orbit around this organelle. Use Shell below to adjust membrane transparency.'
                : organelle.note}
            </p>
          </>
        )}
      </div>

      {/* Actions */}
      <div className="flex flex-col gap-2 border-t border-white/10 px-4 py-2.5">
        {!isInspectingModel ? (
          <>
            <button
              type="button"
              onClick={onExploreModel}
              className="btn-press flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-[#e86f52] px-3 py-2 text-xs font-semibold text-white hover:bg-[#d65c3f]"
            >
              <Box className="h-3.5 w-3.5" />
              <span>Open in Organelle Lab</span>
            </button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onFocus}
                className="btn-press flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-zinc-100 px-3 py-2 text-xs font-semibold text-zinc-950 hover:bg-white"
              >
                <Crosshair className="h-3.5 w-3.5" />
                <span>Focus</span>
              </button>
              <button
                type="button"
                onClick={onToggleIsolate}
                className={`btn-press flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold ${
                  isIsolated
                    ? 'border-[#e86f52] bg-[#e86f52]/15 text-[#f29179] hover:bg-[#e86f52]/25'
                    : 'border-white/12 bg-white/5 text-zinc-200 hover:bg-white/10'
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
            className="btn-press flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-zinc-100 px-3 py-2 text-xs font-semibold text-zinc-950 hover:bg-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Full Cell</span>
          </button>
        )}
      </div>
    </aside>
  );
}
