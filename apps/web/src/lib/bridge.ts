/**
 * Native bridge the Wails desktop shell installs as `window.lorekeeper`.
 * Undefined when the UI runs in a plain browser (dev server or e2e without the shell).
 */
export interface NativeBridge {
  baseUrl: string;
  token: string;
  /** Optional separate origin for images (covers), when it differs from `baseUrl`. */
  imageBase?: string;
  platform: string;
  openDataDir(): Promise<void>;
  chooseDataDir(copyExisting: boolean): Promise<{ ok: boolean }>;
  setTheme(theme: 'dark' | 'light' | 'system'): void;
  onMenu(cb: (action: string) => void): () => void;
}

export const getBridge = (): NativeBridge | undefined =>
  (window as unknown as { lorekeeper?: NativeBridge }).lorekeeper;
