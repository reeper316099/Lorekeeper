/* global window, document */
// Runs before the app bundle so the first paint already has the right theme and accent
// (no dark-to-light flash). It mirrors useTheme() in src/App.tsx and reads the same
// persisted UI store ("lorekeeper-ui"). A separate file, not inline, so the strict CSP
// (script-src 'self') allows it.
(function () {
  var root = document.documentElement;
  var theme = 'system';
  var accent = null;
  var plain = false;
  var ambient = true;
  try {
    var saved = JSON.parse(localStorage.getItem('lorekeeper-ui') || 'null');
    if (saved && saved.state) {
      if (saved.state.theme) theme = saved.state.theme;
      if (saved.state.accent) accent = saved.state.accent;
      if (saved.state.plain === true) plain = true;
      if (saved.state.ambient === false) ambient = false;
    }
  } catch {
    // storage blocked or corrupt: fall back to the system preference
  }
  if (theme === 'system') {
    theme =
      window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches
        ? 'light'
        : 'dark';
  }
  root.dataset.theme = theme === 'light' ? 'light' : 'dark';
  if (plain) root.setAttribute('data-plain', '');
  if (ambient && !plain) root.setAttribute('data-ambient', '');
  // the old ember default is upgraded to brass by the app; until then keep the stylesheet default
  if (accent && /^#[0-9a-f]{6}$/i.test(accent) && accent.toLowerCase() !== '#ff6b3d')
    root.style.setProperty('--brand', accent);
})();
