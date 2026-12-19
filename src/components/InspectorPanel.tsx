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
    <aside className="chrome-bar animate-panel-in flex max-h-[58vh] w-full flex-col overflow-hidden rounded-t-2xl border-t lg:h-full lg:max-h-none lg:w-88 lg:rounded-none lg:border-y-0 lg:border-r-0 lg:border-l">
      {/* Header */}
      <div className="flex items-start justify-between gap-3 border-b border-stone-900/8 px-4 py-3">
        <div className="min-w-0">
          {isInspectingModel && (
            <button
              type="button"
              onClick={onExitExploreModel}
              className="btn-press mb-1.5 inline-flex cursor-pointer items-center gap-1 rounded-md bg-stone-900/6 px-2 py-0.5 text-[11px] font-semibold text-stone-800 hover:bg-stone-900/12"
            >
              <ArrowLeft className="h-3 w-3" />
              <span>Back to Cell</span>
            </button>
          )}
          <div className="text-[11px] font-semibold text-emerald-800">
            {activeSubpart
              ? `${organelle.name} · Sub-part`
              : isInspectingModel
                ? '3D Organelle Explorer'
                : organelle.category}
          </div>
          <h2 className="mt-0.5 text-base font-bold tracking-tight text-[#141a16]">
            {activeSubpart ? activeSubpart.name : organelle.name}
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close inspector"
          className="btn-press cursor-pointer rounded-lg p-1.5 text-stone-400 hover:bg-stone-900/6 hover:text-stone-900"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Body */}
      <div className="thin-scroll flex-1 space-y-4 overflow-y-auto px-4 py-3.5 text-sm">
        {/* Interactive Sub-parts Selector */}
        {subparts.length > 0 && (
          <div className="rounded-xl border border-stone-900/10 bg-white/70 p-3">
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-xs font-semibold text-stone-900">
                Sub-parts ({subparts.length})
              </h3>
              {activeSubpart ? (
                <button
                  type="button"
                  onClick={() => onSelectSubpart(null)}
                  className="cursor-pointer text-[11px] font-semibold text-emerald-800 hover:underline"
                >
                  All overview
                </button>
              ) : (
                <span className="text-[11px] text-[#525d55]">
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
                    className={`btn-press cursor-pointer rounded-xl border px-2.5 py-1 text-xs font-medium ${
                      active
                        ? 'border-[#141a16] bg-[#141a16] text-white shadow-2xs'
                        : 'border-[#141a16]/12 bg-white text-[#36403a] hover:border-emerald-700/40 hover:text-[#141a16]'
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
              <div className="rounded-xl border border-stone-900/8 bg-white/65 px-3 py-2">
                <div className="text-[10px] font-medium text-stone-400">Scale</div>
                <div className="font-mono-tech mt-0.5 text-xs font-medium text-stone-900">
                  {activeSubpart.scale}
                </div>
              </div>
              <div className="rounded-xl border border-stone-900/8 bg-white/65 px-3 py-2">
                <div className="text-[10px] font-medium text-stone-400">
                  Composition
                </div>
                <div className="font-mono-tech mt-0.5 text-xs font-medium text-stone-900">
                  {activeSubpart.composition}
                </div>
              </div>
            </div>

            <p className="text-[13px] leading-relaxed text-stone-800">
              {activeSubpart.role}
            </p>

            <div>
              <h3 className="mb-1 text-xs font-semibold text-stone-900">
                Anatomy
              </h3>
              <p className="text-xs leading-relaxed text-stone-600">
                {activeSubpart.structure}
              </p>
            </div>

            <div>
              <h3 className="mb-1.5 text-xs font-semibold text-stone-900">
                Primary functions
              </h3>
              <ul className="space-y-1.5 border-l-2 border-emerald-700/30 pl-3">
                {activeSubpart.functions.map((fn) => (
                  <li key={fn} className="text-xs leading-relaxed text-[#424d46]">
                    {fn}
                  </li>
                ))}
              </ul>
            </div>

            <p className="rounded-xl border-l-2 border-emerald-700 bg-emerald-900/[0.045] px-3 py-2 text-xs leading-relaxed text-[#2d3831]">
              {activeSubpart.note}
            </p>
          </>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-xl border border-stone-900/8 bg-white/65 px-3 py-2">
                <div className="text-[10px] font-medium text-stone-400">Scale</div>
                <div className="font-mono-tech mt-0.5 text-xs font-medium text-stone-900">
                  {organelle.size}
                </div>
              </div>
              <div className="rounded-xl border border-stone-900/8 bg-white/65 px-3 py-2">
                <div className="text-[10px] font-medium text-stone-400">
                  Typical count
                </div>
                <div className="font-mono-tech mt-0.5 text-xs font-medium text-stone-900">
                  {organelle.typicalCount}
                </div>
              </div>
            </div>

            <p className="text-[13px] leading-relaxed text-stone-800">
              {organelle.summary}
            </p>

            <div>
              <h3 className="mb-1 text-xs font-semibold text-stone-900">
                Anatomy
              </h3>
              <p className="text-xs leading-relaxed text-stone-600">
                {organelle.structure}
              </p>
            </div>

            <div>
              <h3 className="mb-1.5 text-xs font-semibold text-stone-900">
                Primary functions
              </h3>
              <ul className="space-y-1.5 border-l-2 border-emerald-700/30 pl-3">
                {organelle.functions.map((fn) => (
                  <li key={fn} className="text-xs leading-relaxed text-[#424d46]">
                    {fn}
                  </li>
                ))}
              </ul>
            </div>

            <p className="rounded-xl border-l-2 border-emerald-700 bg-emerald-900/[0.045] px-3 py-2 text-xs leading-relaxed text-[#2d3831]">
              {isInspectingModel
                ? 'Drag to orbit around this organelle. Use Outer Shell below to adjust membrane transparency.'
                : organelle.note}
            </p>
          </>
        )}
      </div>

      {/* Actions */}
      <div className="flex flex-col gap-2 border-t border-stone-900/8 px-4 py-2.5">
        {!isInspectingModel ? (
          <>
            <button
              type="button"
              onClick={onExploreModel}
              className="btn-press flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-3 py-2 text-xs font-semibold text-white shadow-xs hover:bg-emerald-800"
            >
              <Box className="h-3.5 w-3.5" />
              <span>Open in Organelle Lab</span>
            </button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onFocus}
                className="btn-press flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#141a16] px-3 py-2 text-xs font-semibold text-white shadow-xs hover:bg-[#232d27]"
              >
                <Crosshair className="h-3.5 w-3.5" />
                <span>Focus</span>
              </button>
              <button
                type="button"
                onClick={onToggleIsolate}
                className={`btn-press flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold ${
                  isIsolated
                    ? 'border-emerald-800 bg-emerald-50 text-emerald-900 hover:bg-emerald-100'
                    : 'border-[#141a16]/12 bg-white text-[#36403a] hover:bg-[#f4f6f3]'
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
            className="btn-press flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-stone-900 px-3 py-2 text-xs font-semibold text-stone-50 hover:bg-stone-800"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Full Cell</span>
          </button>
        )}
      </div>
    </aside>
  );
}
