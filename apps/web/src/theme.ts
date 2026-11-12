import type { ThemeMode } from '@woven/ui';

const KEY = 'woven-theme';

/** Last chosen theme, so the first paint already uses it. Storage can be
 *  unavailable (private mode / blocked), in which case we follow the system. */
export function readStoredTheme(): ThemeMode {
  try {
    const value = window.localStorage.getItem(KEY);
    return value === 'light' || value === 'dark' ? value : 'system';
  } catch {
    return 'system';
  }
}

/** Persists the choice and applies it: `html.light` / `html.dark` force a scheme
 *  over the OS one (see postcss.config.cjs); no class follows the system. */
export function applyTheme(mode: ThemeMode) {
  const root = document.documentElement;
  root.classList.toggle('light', mode === 'light');
  root.classList.toggle('dark', mode === 'dark');
  try {
    window.localStorage.setItem(KEY, mode);
  } catch {
    // Not persisted; the profile still keeps the choice across devices.
  }
}
