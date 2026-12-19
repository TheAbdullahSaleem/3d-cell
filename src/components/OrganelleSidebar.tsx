import { useMemo, useState } from 'react';
import { Eye, EyeOff, PanelLeftClose, Search, X } from 'lucide-react';
import { ORGANELLES, type OrganelleCategory, type OrganelleInfo } from '../data/organelles';

interface OrganelleSidebarProps {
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
      ? ORGANELLES.filter(
          (o) =>
            o.name.toLowerCase().includes(q) ||
            o.category.toLowerCase().includes(q) ||
            o.summary.toLowerCase().includes(q)
        )
      : ORGANELLES;

    const map = new Map<OrganelleCategory, OrganelleInfo[]>();
    for (const cat of CATEGORY_ORDER) {
      const items = filtered.filter((o) => o.category === cat);
      if (items.length > 0) map.set(cat, items);
    }
    return map;
  }, [query]);

  if (!isOpen) return null;

  return (
    <aside
      className={
        variant === 'sheet'
          ? 'chrome-bar animate-panel-in flex max-h-[62vh] w-full flex-col overflow-hidden rounded-t-xl border-t'
          : 'panel-surface animate-panel-in flex max-h-full w-66 flex-col overflow-hidden rounded-xl'
      }
    >
      <div className="flex items-center justify-between border-b border-white/10 px-3.5 py-2.5">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold tracking-tight text-zinc-100">
            Structures
          </span>
          <span className="font-mono-tech rounded bg-white/8 px-1.5 py-0.5 text-[10px] font-medium text-zinc-400">
            {ORGANELLES.length - hiddenIds.size}/{ORGANELLES.length}
          </span>
        </div>
        <div className="flex items-center gap-1">
          {hiddenIds.size > 0 && (
            <button
              type="button"
              onClick={onShowAll}
              className="btn-press cursor-pointer rounded-md px-2 py-1 text-[11px] font-medium text-[#f29179] hover:bg-[#e86f52]/15"
            >
              Show all
            </button>
          )}
          <button
            type="button"
            onClick={() => onSetOpen(false)}
            aria-label="Close structures panel"
            className="btn-press cursor-pointer rounded-md p-1 text-zinc-400 hover:bg-white/10 hover:text-zinc-100"
          >
            <PanelLeftClose className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="border-b border-white/10 px-3 py-2.5">
        <div className="relative flex items-center">
          <Search className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-zinc-500" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search structures..."
            aria-label="Search structures"
            className="w-full rounded-lg border border-white/10 bg-white/5 py-1.5 pl-8 pr-7 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-[#e86f52]/60 focus:bg-white/8 focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="absolute right-2 cursor-pointer rounded p-0.5 text-zinc-400 hover:text-zinc-200"
            >
              <X className="h-3 w-3" />
            </button>
          )}
        </div>
      </div>

      <div className="thin-scroll flex-1 space-y-3.5 overflow-y-auto px-2 py-3">
        {grouped.size === 0 ? (
          <p className="px-2 py-6 text-center text-xs text-zinc-500">
            No structures match &ldquo;{query}&rdquo;
          </p>
        ) : (
          Array.from(grouped.entries()).map(([category, items]) => (
            <div key={category}>
              <div className="px-2.5 pb-1 text-[11px] font-medium text-zinc-500">
                {category}
              </div>
              <div className="space-y-0.5">
                {items.map((org) => {
                  const isSelected = selectedId === org.id;
                  const isHidden = hiddenIds.has(org.id);
                  return (
                    <div
                      key={org.id}
                      className={`group flex items-center justify-between rounded-lg px-2.5 py-1.5 transition-colors duration-150 ${
                        isSelected
                          ? 'bg-[#e86f52] text-white'
                          : 'text-zinc-300 hover:bg-white/6 hover:text-zinc-100'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onSelect(org.id)}
                        className="flex min-w-0 flex-1 cursor-pointer items-center justify-between gap-2 text-left"
                      >
                        <span
                          className={`truncate text-xs font-medium ${
                            isHidden && !isSelected ? 'text-zinc-500 line-through' : ''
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
                            ? 'text-white/80 hover:bg-white/15 hover:text-white'
                            : 'text-zinc-500 opacity-60 hover:bg-white/10 hover:text-zinc-200 group-hover:opacity-100'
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
