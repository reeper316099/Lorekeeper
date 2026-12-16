import { Fragment, useEffect, useRef, useState } from 'react';
import { useFocusTrap } from '../lib/focus';
import { APP_NAME } from '@lorekeeper/shared';
import { useCategories, useMeta } from '../lib/queries';
import { resolveTheme, useUI, type Route } from '../lib/store';
import { Icon, IconButton, Modal, SearchInput, type IconName } from './ui';

const NAV: { route: Route; label: string; icon: IconName; hint?: string }[] = [
  { route: 'dashboard', label: 'Dashboard', icon: 'dash' },
  { route: 'library', label: 'Library', icon: 'library' },
  { route: 'categories', label: 'Categories', icon: 'folder' },
  { route: 'tags', label: 'Tags', icon: 'tag' },
  { route: 'import', label: 'Import / Export', icon: 'import' },
  { route: 'anilist', label: 'AniList', icon: 'link' },
  { route: 'settings', label: 'Settings', icon: 'settings' },
];

/** Below this width the sidebar becomes a slide-over menu. Mirrors the CSS breakpoint. */
const MOBILE = '(max-width: 899px)';

export function Sidebar() {
  const { route, set, filters, setFilters, theme, sidebarCollapsed, navOpen } = useUI();
  const cats = useCategories().data ?? [];
  const [showEmpty, setShowEmpty] = useState(false);
  const go = (r: Route) => set({ route: r, navOpen: false });
  const openCat = (id: string) => {
    setFilters({ category: [id], library: 'all' });
    go('library');
  };
  const shown = resolveTheme(theme);
  const empty = cats.filter((c) => !c.count).length;
  const navRef = useRef<HTMLElement>(null);
  // as a mobile slide-over the menu behaves like a dialog: focus moves in, Tab stays inside
  useFocusTrap(navRef, navOpen);

  // Escape closes the mobile menu; growing past the breakpoint resets it.
  useEffect(() => {
    if (!navOpen) return;
    const key = (e: KeyboardEvent) => e.key === 'Escape' && set({ navOpen: false });
    const mq = window.matchMedia(MOBILE);
    const change = () => !mq.matches && set({ navOpen: false });
    document.addEventListener('keydown', key);
    mq.addEventListener('change', change);
    return () => {
      document.removeEventListener('keydown', key);
      mq.removeEventListener('change', change);
    };
  }, [navOpen, set]);

  return (
    <>
      {navOpen && <div className="scrim nav-scrim" onClick={() => set({ navOpen: false })} />}
      <nav ref={navRef} className={`sidebar ${navOpen ? 'open' : ''}`} aria-label="Main">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            <svg className="brand-sigil" focusable="false">
              <use href="#orn-sigil" />
            </svg>
          </span>
          <span className="brand-name">{APP_NAME}</span>
          <IconButton
            icon="close"
            label="Close menu"
            size="sm"
            className="nav-close"
            onClick={() => set({ navOpen: false })}
          />
        </div>
        <div className="nav">
          {NAV.map((n) => (
            <button
              key={n.route}
              type="button"
              className="nav-item"
              aria-current={route === n.route ? 'page' : undefined}
              onClick={() => go(n.route)}
              title={sidebarCollapsed ? n.label : undefined}
            >
              <Icon name={n.icon} size={18} />
              <span className="nav-text">{n.label}</span>
            </button>
          ))}
        </div>
        <div className="cat-list">
          {(['reading', 'watching'] as const).map((lib) => {
            const list = cats.filter((c) => c.library === lib && (showEmpty || c.count));
            return (
              <div key={lib} className="nav">
                <div className="nav-label">
                  <Icon name={lib === 'reading' ? 'book' : 'video'} size={13} />
                  {lib === 'reading' ? 'Reading' : 'Watching'}
                </div>
                {list.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    className="nav-item sub"
                    onClick={() => openCat(c.id)}
                    aria-current={
                      route === 'library' &&
                      filters.category.length === 1 &&
                      filters.category[0] === c.id
                        ? 'true'
                        : undefined
                    }
                  >
                    <span className="cat-dot" style={{ background: c.color }} />
                    <span className="nav-text truncate">{c.name}</span>
                    <span className="nav-count">{c.count}</span>
                  </button>
                ))}
                {list.length === 0 && <div className="nav-empty">No titles yet</div>}
              </div>
            );
          })}
          {empty > 0 && (
            <button
              type="button"
              className="nav-more"
              aria-expanded={showEmpty}
              onClick={() => setShowEmpty((v) => !v)}
            >
              <Icon name={showEmpty ? 'chevron-up' : 'chevron-down'} size={14} />
              {showEmpty
                ? 'Hide empty categories'
                : `Show ${empty} empty categor${empty === 1 ? 'y' : 'ies'}`}
            </button>
          )}
        </div>
        <div className="side-foot">
          <button
            type="button"
            className="nav-item"
            onClick={() => set({ theme: shown === 'dark' ? 'light' : 'dark' })}
            title={sidebarCollapsed ? 'Switch theme' : undefined}
          >
            <Icon name={shown === 'light' ? 'sun' : 'moon'} size={18} />
            <span className="nav-text">
              {shown === 'light' ? 'Light' : 'Dark'} theme
              {theme === 'system' && <span className="nav-sub"> · system</span>}
              <span className="sr-only">, switch to {shown === 'light' ? 'dark' : 'light'}</span>
            </span>
          </button>
          <button
            type="button"
            className="nav-item collapse-btn"
            onClick={() => set({ sidebarCollapsed: !sidebarCollapsed })}
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-pressed={sidebarCollapsed}
            title={sidebarCollapsed ? 'Expand sidebar' : undefined}
          >
            <Icon name={sidebarCollapsed ? 'panel-open' : 'panel-close'} size={18} />
            <span className="nav-text">{sidebarCollapsed ? 'Expand' : 'Collapse'}</span>
          </button>
        </div>
      </nav>
    </>
  );
}

export function TopBar({ searchRef }: { searchRef: React.RefObject<HTMLInputElement | null> }) {
  const { filters, setFilters, set } = useUI();
  const meta = useMeta().data;
  // Keep typing instant: the field is local state, the query follows ~120 ms after the last keystroke.
  const [text, setText] = useState(filters.q);
  useEffect(() => setText(filters.q), [filters.q]);
  useEffect(() => {
    if (text === filters.q) return;
    const t = setTimeout(() => {
      setFilters({ q: text });
      if (useUI.getState().route !== 'library') set({ route: 'library' });
    }, 120);
    return () => clearTimeout(t);
  }, [text, filters.q, setFilters, set]);
  const isMac = /Mac|iP(hone|ad)/.test(navigator.platform);
  return (
    <header className="topbar">
      <IconButton
        icon="menu"
        label="Open menu"
        className="menu-btn"
        onClick={() => set({ navOpen: true })}
      />
      <SearchInput
        ref={searchRef}
        className="topbar-search"
        aria-label="Search titles"
        placeholder={`Search ${meta?.entries?.toLocaleString() ?? ''} titles, tags, notes…`}
        value={text}
        kbd="/"
        onClear={() => setText('')}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Escape') (e.target as HTMLInputElement).blur();
        }}
      />
      <div className="topbar-actions">
        <button
          type="button"
          className="btn ghost topbar-cmd"
          onClick={() => set({ palette: true })}
          title="Command palette"
        >
          <Icon name="command" size={16} />
          <span className="sr-only">Open command palette</span>
          <kbd aria-hidden="true">{isMac ? '⌘K' : 'Ctrl K'}</kbd>
        </button>
        <IconButton
          icon="keyboard"
          label="Keyboard shortcuts"
          onClick={() => set({ help: true })}
        />
        <button
          type="button"
          className="btn primary add-btn"
          onClick={() => set({ quickAdd: true })}
        >
          <Icon name="plus" size={16} />
          <span className="add-label">Add title</span>
        </button>
      </div>
    </header>
  );
}

export function HelpModal() {
  const { help, set } = useUI();
  if (!help) return null;
  const groups: [string, [string, string][]][] = [
    [
      'Anywhere',
      [
        ['⌘/Ctrl K', 'Command palette'],
        ['/', 'Focus search'],
        ['N  ·  ⌘/Ctrl N', 'Add a title'],
        ['?', 'This help'],
        ['Esc', 'Close panel or dialog'],
      ],
    ],
    [
      'Library',
      [
        ['J / K', 'Move down / up'],
        ['E', 'Edit selected title'],
        ['+ / −', 'Progress up / down'],
        ['X', 'Select row'],
        ['F', 'Toggle favorite'],
      ],
    ],
  ];
  return (
    <Modal title="Keyboard shortcuts" onClose={() => set({ help: false })}>
      {groups.map(([name, rows]) => (
        <section key={name} className="help-group">
          <h3 className="t-caption">{name}</h3>
          <dl className="help-grid">
            {rows.map(([k, v]) => (
              <Fragment key={k}>
                <dt>
                  <kbd>{k}</kbd>
                </dt>
                <dd>{v}</dd>
              </Fragment>
            ))}
          </dl>
        </section>
      ))}
    </Modal>
  );
}
