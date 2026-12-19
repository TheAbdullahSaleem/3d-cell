import { useMemo, useState } from 'react';
import { Eye, EyeOff, PanelLeftClose, Search, X } from 'lucide-react';
import { ORGANELLES, type OrganelleCategory, type OrganelleInfo } from '../data/organelles';

interface OrganelleSidebarProps {
  organelles?: OrganelleInfo[];
  selectedId: string | null;
  hiddenIds: Set<string>;
  isOpen: boolean;
  variant?: 'rail' | 'sheet';
  onSetOpen: (open: boolean) => void;
  onSelect: (id: string) => void;
  onToggleVisibility: (id: string) => void;
  onShowAll: () => void;
}

const CATEGORY_ORDER: OrganelleCategory[] = [
  'Genetic Control',
  'Endomembrane System',
  'Energy & Metabolism',
  'Structure & Division',
  'Boundary & Matrix',
];

export function OrganelleSidebar({
  organelles = ORGANELLES,
  selectedId,
  hiddenIds,
  isOpen,
  variant = 'rail',
  onSetOpen,
  onSelect,
  onToggleVisibility,
  onShowAll,
}: OrganelleSidebarProps) {
  const [query, setQuery] = useState('');

  const grouped = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = q
      ? organelles.filter(
          (o) =>
            o.name.toLowerCase().includes(q) ||
            o.category.toLowerCase().includes(q) ||
            o.summary.toLowerCase().includes(q)
        )
      : organelles;

    const map = new Map<OrganelleCategory, OrganelleInfo[]>();
    for (const cat of CATEGORY_ORDER) {
      const items = filtered.filter((o) => o.category === cat);
      if (items.length > 0) map.set(cat, items);
    }
    return map;
  }, [organelles, query]);

  if (!isOpen) return null;

  return (
    <aside
      className={
        variant === 'sheet'
          ? 'chrome-bar animate-panel-in flex max-h-[62vh] w-full flex-col overflow-hidden rounded-t-lg border-t'
          : 'panel-surface animate-panel-in flex max-h-full w-66 flex-col overflow-hidden rounded-md'
      }
    >
      <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-3.5 py-2.5">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold tracking-tight text-[var(--text-primary)]">
            Structures
          </span>
          <span className="font-mono-tech rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--text-secondary)]">
            {organelles.length - hiddenIds.size}/{organelles.length}
          </span>
        </div>
        <div className="flex items-center gap-1">
          {hiddenIds.size > 0 && (
            <button
              type="button"
              onClick={onShowAll}
              className="btn-press cursor-pointer rounded-[3px] bg-[var(--accent-soft)] px-2 py-1 text-[11px] font-semibold text-[var(--accent-text)] hover:bg-[var(--accent)] hover:text-[var(--accent-ink)]"
            >
              Show all
            </button>
          )}
          <button
            type="button"
            onClick={() => onSetOpen(false)}
            aria-label="Close structures panel"
            className="btn-press cursor-pointer rounded-[3px] p-1 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle-hover)] hover:text-[var(--text-primary)]"
          >
            <PanelLeftClose className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="border-b border-[var(--border-subtle)] px-3 py-2.5">
        <div className="relative flex items-center">
          <Search className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-[var(--text-muted)]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search structures..."
            aria-label="Search structures"
            className="w-full rounded-sm border border-[var(--border-subtle)] bg-[var(--bg-input)] py-1.5 pl-8 pr-7 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-border)] focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="absolute right-2 cursor-pointer rounded p-0.5 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            >
              <X className="h-3 w-3" />
            </button>
          )}
        </div>
      </div>

      <div className="thin-scroll flex-1 space-y-3.5 overflow-y-auto px-2 py-3">
        {grouped.size === 0 ? (
          <p className="px-2 py-6 text-center text-xs text-[var(--text-muted)]">
            No structures match &ldquo;{query}&rdquo;
          </p>
        ) : (
          Array.from(grouped.entries()).map(([category, items]) => (
            <div key={category}>
              <div className="px-2.5 pb-1 text-[11px] font-medium text-[var(--text-muted)]">
                {category}
              </div>
              <div className="space-y-0.5">
                {items.map((org) => {
                  const isSelected = selectedId === org.id;
                  const isHidden = hiddenIds.has(org.id);
                  return (
                    <div
                      key={org.id}
                      className={`group flex items-center justify-between rounded-sm px-2.5 py-1.5 transition-colors duration-150 ${
                        isSelected
                          ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                          : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onSelect(org.id)}
                        className="flex min-w-0 flex-1 cursor-pointer items-center justify-between gap-2 text-left"
                      >
                        <span
                          className={`truncate text-xs font-medium ${
                            isHidden && !isSelected ? 'text-[var(--text-muted)] line-through' : ''
                          }`}
                        >
                          {org.name}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleVisibility(org.id)}
                        aria-label={isHidden ? `Show ${org.name}` : `Hide ${org.name}`}
                        className={`btn-press ml-1.5 cursor-pointer rounded p-1 ${
                          isSelected
                            ? 'text-zinc-900/75 hover:bg-black/10 hover:text-zinc-950'
                            : 'text-[var(--text-muted)] opacity-60 hover:bg-[var(--bg-subtle-hover)] hover:text-[var(--text-primary)] group-hover:opacity-100'
                        }`}
                      >
                        {isHidden ? (
                          <EyeOff className="h-3.5 w-3.5" />
                        ) : (
                          <Eye className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          ))
        )}
      </div>
    </aside>
  );
}
