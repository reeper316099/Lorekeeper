import { useEffect, useRef } from 'react';
import { readableTextColor } from '@lorekeeper/shared';
import { Dashboard } from './components/Dashboard';
import { Drawer } from './components/Drawer';
import { Library } from './components/Library';
import { AniListPage } from './components/AniList';
import { ErrorBoundary } from './components/ErrorBoundary';
import { CategoriesPage, TagsPage } from './components/Managers';
import { ImportPage } from './components/ImportWizard';
import { Palette } from './components/Palette';
import { SettingsPage, useSyncSettings } from './components/Settings';
import { QuickAdd } from './components/QuickAdd';
import { HelpModal, Sidebar, TopBar } from './components/Shell';
import { OrnamentSprite, Toasts } from './components/ui';
import { accentInks } from './lib/accent';
import { isTyping } from './lib/helpers';
import { getBridge } from './lib/bridge';
import { useServerEvents } from './lib/queries';
import { useUI } from './lib/store';

function useTheme() {
  const { theme, accent, plain, ambient } = useUI();
  useEffect(() => {
    // switches for the decorative layer (see base.css): both are plain attributes on <html>
    const root = document.documentElement;
    root.toggleAttribute('data-plain', plain);
    root.toggleAttribute('data-ambient', ambient && !plain);
  }, [plain, ambient]);
  useEffect(() => {
    const apply = () => {
      const dark =
        theme === 'system'
          ? window.matchMedia('(prefers-color-scheme: dark)').matches
          : theme === 'dark';
      document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    };
    apply();
    getBridge()?.setTheme(theme); // native title bar / menus follow the app theme
    if (theme !== 'system') return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [theme]);
  useEffect(() => {
    // The accent setting is the brand colour; tokens.css derives --primary, gradients and glows.
    document.documentElement.style.setProperty('--brand', accent);
    // ink for links and labels is clamped to stay readable whatever accent was chosen
    const ink = accentInks(accent);
    document.documentElement.style.setProperty('--ink-dark', ink.dark);
    document.documentElement.style.setProperty('--ink-light', ink.light);
    document.documentElement.style.setProperty(
      '--on-primary',
      readableTextColor(accent) === '#000000' ? '#1a1008' : '#ffffff', // design-ok: text colour computed for a user-chosen accent
    );
  }, [accent]);
}

export function App() {
  useTheme();
  useServerEvents();
  useSyncSettings();
  useEffect(() => {
    // Native menu items (File ▸ New Title, View ▸ Library, …) arrive as named actions.
    return getBridge()?.onMenu((action) => {
      const ui = useUI.getState();
      if (action === 'new') ui.set({ quickAdd: true });
      else if (action === 'palette') ui.set({ palette: true });
      else if (action === 'help') ui.set({ help: true });
      else if (
        action === 'import' ||
        action === 'settings' ||
        action === 'dashboard' ||
        action === 'library'
      )
        ui.set({ route: action });
    });
  }, []);
  const searchRef = useRef<HTMLInputElement>(null);
  const { route, sidebarCollapsed, set } = useUI();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      if (mod && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        set({ quickAdd: true });
        return;
      }
      if (mod && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        set({ palette: !useUI.getState().palette });
        return;
      }
      if (isTyping(e.target) || mod || e.altKey) return;
      if (e.key === '/') {
        e.preventDefault();
        set({ route: 'library' });
        searchRef.current?.focus();
      } else if (e.key === 'n') {
        e.preventDefault();
        set({ quickAdd: true });
      } else if (e.key === '?') set({ help: true });
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [set]);

  return (
    <div className={`app ${sidebarCollapsed ? 'collapsed' : ''}`}>
      <OrnamentSprite />
      <a
        className="skip-link"
        href="#main"
        onClick={(e) => {
          e.preventDefault();
          document.getElementById('main')?.focus();
        }}
      >
        Skip to main content
      </a>
      <Sidebar />
      <div className="main">
        <TopBar searchRef={searchRef} />
        <main className="page" id="main" tabIndex={-1}>
          <ErrorBoundary resetKey={route}>
            <div key={route} className="route-enter">
              {route === 'library' && <Library />}
              {route === 'dashboard' && <Dashboard />}
              {route === 'categories' && <CategoriesPage />}
              {route === 'tags' && <TagsPage />}
              {route === 'anilist' && <AniListPage />}
              {route === 'import' && <ImportPage />}
              {route === 'settings' && <SettingsPage />}
            </div>
          </ErrorBoundary>
        </main>
      </div>
      <Drawer />
      <QuickAdd />
      <Palette />
      <HelpModal />
      <Toasts />
    </div>
  );
}
