import { X } from 'lucide-react';
import { CELL_TYPES, type CellTypeId } from '../data/cellTypes';

interface CellPickerModalProps {
  open: boolean;
  activeCellId: CellTypeId;
  onSelect: (id: CellTypeId) => void;
  onClose: () => void;
}

export function CellPickerModal({
  open,
  activeCellId,
  onSelect,
  onClose,
}: CellPickerModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="choose-cell-title"
      onClick={onClose}
    >
      <div
        className="animate-panel-in flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-md border border-[var(--border-panel)] bg-[var(--bg-modal)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-3.5">
          <div>
            <h2
              id="choose-cell-title"
              className="text-sm font-bold tracking-tight text-[var(--text-primary)]"
            >
              Choose Cell
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              Switch between interactive 3D cell specimens
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close cell picker"
            className="btn-press cursor-pointer rounded-sm p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle-hover)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="thin-scroll grid gap-2.5 overflow-y-auto p-4 sm:grid-cols-2">
          {CELL_TYPES.map((cell) => {
            const isActive = cell.id === activeCellId;
            return (
              <button
                key={cell.id}
                type="button"
                onClick={() => {
                  onSelect(cell.id);
                  onClose();
                }}
                className={`btn-press flex cursor-pointer flex-col items-start rounded-sm border p-3.5 text-left transition-colors ${
                  isActive
                    ? 'border-[var(--text-primary)] bg-[var(--bg-subtle-hover)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-subtle)] hover:border-[var(--text-muted)] hover:bg-[var(--bg-subtle-hover)]'
                }`}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span className="text-xs font-bold tracking-tight text-[var(--text-primary)]">
                    {cell.name}
                  </span>
                  <span
                    className={`font-mono-tech rounded-[3px] px-1.5 py-0.5 text-[10px] font-semibold ${
                      isActive
                        ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                        : 'bg-[var(--bg-input)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {isActive ? 'Active' : cell.ready ? cell.scale : 'Next'}
                  </span>
                </div>

                <div className="mt-1 flex items-center gap-2 text-[11px] font-medium text-[var(--text-muted)]">
                  <span>{cell.classification}</span>
                  <span>·</span>
                  <span className="font-mono-tech">{cell.scale}</span>
                </div>

                <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {cell.description}
                </p>

                <div className="mt-2.5 flex flex-wrap gap-1">
                  {cell.highlights.slice(0, 4).map((tag) => (
                    <span
                      key={tag}
                      className="rounded-[3px] border border-[var(--border-subtle)] bg-[var(--bg-panel)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--text-secondary)]"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
