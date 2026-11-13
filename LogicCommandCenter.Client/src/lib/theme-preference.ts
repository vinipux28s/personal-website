export type ThemePreference = 'system' | 'light' | 'dark';
export type ResolvedThemeMode = 'light' | 'dark';

export const THEME_STORAGE_KEY = 'lcc-theme-mode';

export function readThemePreference(): ThemePreference {
  if (typeof window === 'undefined') {
    return 'system';
  }

  let stored: string | null = null;
  try { stored = window.localStorage.getItem(THEME_STORAGE_KEY); } catch {}
  if (stored === 'light' || stored === 'dark' || stored === 'system') {
    return stored;
  }
  const current = document.documentElement.dataset.themePreference;
  if (current === 'light' || current === 'dark' || current === 'system') return current;

  return 'system';
}

export function readSystemThemeMode(): ResolvedThemeMode {
  if (typeof window === 'undefined') {
    return 'dark';
  }

  return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
}

export function resolveThemeMode(preference: ThemePreference, systemTheme: ResolvedThemeMode): ResolvedThemeMode {
  if (preference === 'system') {
    return systemTheme;
  }

  return preference;
}

export function getNextThemePreference(current: ThemePreference): ThemePreference {
  if (current === 'system') {
    return readSystemThemeMode() === 'light' ? 'dark' : 'light';
  }

  return current === 'light' ? 'dark' : 'light';
}

export function applyResolvedThemeToDocument(resolvedTheme: ResolvedThemeMode, preference: ThemePreference) {
  const root = document.documentElement;
  root.classList.toggle('dark', resolvedTheme === 'dark');
  if (root.dataset.theme !== resolvedTheme) root.dataset.theme = resolvedTheme;
  if (root.dataset.themePreference !== preference) root.dataset.themePreference = preference;
  if (root.style.colorScheme !== resolvedTheme) root.style.colorScheme = resolvedTheme;
}
