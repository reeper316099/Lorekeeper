// design-ok-file: default accent colour is data, not styling
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export type Route =
  'dashboard' | 'library' | 'categories' | 'tags' | 'import' | 'anilist' | 'settings';

export interface Filters {
  q: string;
  library: 'all' | 'reading' | 'watching';
  category: string[];
  status: string[];
  tags: string[];
  tagMode: 'all' | 'any';
  excludeTags: string[];
  mediaType: string[];
  minScore: string;
  maxScore: string;
  source: string;
  behind: boolean;
  hasNotes: boolean;
  favorite: boolean;
  sort: string;
  order: 'asc' | 'desc';
}

export const defaultFilters: Filters = {
  q: '',
  library: 'all',
  category: [],
  status: [],
  tags: [],
  tagMode: 'all',
  excludeTags: [],
  mediaType: [],
  minScore: '',
  maxScore: '',
  source: '',
  behind: false,
  hasNotes: false,
  favorite: false,
  sort: 'title',
  order: 'asc',
};

/** localStorage can be blocked or throw; fall back to memory. */
const safeStorage = createJSONStorage(() => ({
  getItem: (k: string) => {
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  },
  setItem: (k: string, v: string) => {
    try {
      localStorage.setItem(k, v);
    } catch {
      /* ignore */
    }
  },
  removeItem: (k: string) => {
    try {
      localStorage.removeItem(k);
    } catch {
      /* ignore */
    }
  },
}));

export const ALL_COLUMNS = [
  'category',
  'status',
  'score',
  'progress',
  'tags',
  'leftOff',
  'updated',
] as const;
export type ColumnKey = (typeof ALL_COLUMNS)[number];

export interface Toast {
  id: number;
  message: string;
  tone?: 'info' | 'error' | 'success';
  action?: { label: string; run: () => void };
}

interface UI {
  theme: 'dark' | 'light' | 'system';
  accent: string;
  density: 'comfortable' | 'compact';
  /** Plain reading: flat panels, no textures, vignette, ornaments, glow or motion. */
  plain: boolean;
  /** Ambient light: a slow candle flicker behind the app. Ignored while plain is on. */
  ambient: boolean;
  sidebarCollapsed: boolean;
  /** Mobile slide-over navigation (not persisted). */
  navOpen: boolean;
  route: Route;
  view: 'table' | 'grid';
  columns: ColumnKey[];
  filters: Filters;
  selected: string[];
  cursor: string | null;
  drawerId: string | null;
  quickAdd: boolean;
  help: boolean;
  palette: boolean;
  toasts: Toast[];
  set: (patch: Partial<UI>) => void;
  setFilters: (patch: Partial<Filters>) => void;
  resetFilters: () => void;
  toggleSelected: (id: string) => void;
  toast: (t: Omit<Toast, 'id'>) => void;
  dismissToast: (id: number) => void;
}

let toastId = 1;

/** Brass: the Arcane Library default accent. */
export const DEFAULT_ACCENT = '#d2a24c';
/** The previous default (ember). Saved settings that still hold it are upgraded to brass. */
const OLD_DEFAULT_ACCENT = '#ff6b3d';
/** True for the ember the server's settings.json still defaults to (compared case-insensitively). */
export const isLegacyDefaultAccent = (c: string) => c.toLowerCase() === OLD_DEFAULT_ACCENT;

export const useUI = create<UI>()(
  persist(
    (set) => ({
      theme: 'system',
      accent: DEFAULT_ACCENT,
      density: 'comfortable',
      plain: false,
      ambient: true,
      sidebarCollapsed: false,
      navOpen: false,
      route: 'library',
      view: 'table',
      columns: ['category', 'status', 'score', 'progress', 'tags', 'leftOff'],
      filters: defaultFilters,
      selected: [],
      cursor: null,
      drawerId: null,
      quickAdd: false,
      help: false,
      palette: false,
      toasts: [],
      set: (patch) => set(patch),
      setFilters: (patch) => set((s) => ({ filters: { ...s.filters, ...patch }, selected: [] })),
      resetFilters: () => set({ filters: defaultFilters, selected: [] }),
      toggleSelected: (id) =>
        set((s) => ({
          selected: s.selected.includes(id)
            ? s.selected.filter((x) => x !== id)
            : [...s.selected, id],
        })),
      toast: (t) => {
        const id = toastId++;
        set((s) => ({ toasts: [...s.toasts, { ...t, id }] }));
        setTimeout(
          () => set((s) => ({ toasts: s.toasts.filter((x) => x.id !== id) })),
          t.action ? 7000 : 4000,
        );
      },
      dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((x) => x.id !== id) })),
    }),
    {
      name: 'lorekeeper-ui',
      version: 2,
      // v1 -> v2: only the untouched old default accent moves to brass; a colour the user picked stays.
      migrate: (persisted) => {
        const s = (persisted ?? {}) as { accent?: string };
        if (s.accent && isLegacyDefaultAccent(s.accent)) s.accent = DEFAULT_ACCENT;
        return s as never;
      },
      storage: safeStorage,
      partialize: (s) => ({
        theme: s.theme,
        accent: s.accent,
        density: s.density,
        plain: s.plain,
        ambient: s.ambient,
        sidebarCollapsed: s.sidebarCollapsed,
        route: s.route,
        view: s.view,
        columns: s.columns,
        filters: s.filters,
      }),
    },
  ),
);

/** Filters → API query string. Only non-default values are sent. */
export function filtersToParams(f: Filters): URLSearchParams {
  const p = new URLSearchParams();
  if (f.q.trim()) p.set('q', f.q.trim());
  if (f.library !== 'all') p.set('library', f.library);
  if (f.category.length) p.set('category', f.category.join(','));
  if (f.status.length) p.set('status', f.status.join(','));
  if (f.tags.length) p.set('tags', f.tags.join(','));
  if (f.tags.length) p.set('tagMode', f.tagMode);
  if (f.excludeTags.length) p.set('excludeTags', f.excludeTags.join(','));
  if (f.mediaType.length) p.set('mediaType', f.mediaType.join(','));
  if (f.minScore) p.set('minScore', f.minScore);
  if (f.maxScore) p.set('maxScore', f.maxScore);
  if (f.source) p.set('source', f.source);
  if (f.behind) p.set('behind', 'true');
  if (f.hasNotes) p.set('hasNotes', 'true');
  if (f.favorite) p.set('favorite', 'true');
  // With a search term, relevance ordering applies unless the user picked a sort explicitly.
  if (f.sort !== 'title' || !f.q.trim()) p.set('sort', f.sort);
  p.set('order', f.order);
  return p;
}

export function activeFilterCount(f: Filters): number {
  return (
    (f.library !== 'all' ? 1 : 0) +
    f.category.length +
    f.status.length +
    f.tags.length +
    f.excludeTags.length +
    f.mediaType.length +
    (f.minScore ? 1 : 0) +
    (f.maxScore ? 1 : 0) +
    (f.source ? 1 : 0) +
    (f.behind ? 1 : 0) +
    (f.hasNotes ? 1 : 0) +
    (f.favorite ? 1 : 0)
  );
}

/** The theme actually on screen: 'system' resolves through the OS colour-scheme preference. */
export function resolveTheme(theme: 'dark' | 'light' | 'system'): 'dark' | 'light' {
  if (theme !== 'system') return theme;
  return typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-color-scheme: light)').matches
    ? 'light'
    : 'dark';
}
