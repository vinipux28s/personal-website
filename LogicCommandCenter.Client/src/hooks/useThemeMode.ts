import { startTransition, useEffect, useState } from 'react';
import {
  applyResolvedThemeToDocument,
  readSystemThemeMode,
  readThemePreference,
  resolveThemeMode,
  THEME_STORAGE_KEY,
  type ResolvedThemeMode,
  type ThemePreference,
} from '../lib/theme-preference';
import { useHydrated } from '../lib/render-state';

export type { ResolvedThemeMode, ThemePreference };

export function useThemeMode() {
  const hydrated = useHydrated();
  const [themePreference, setThemePreference] = useState<ThemePreference>(() => hydrated ? readThemePreference() : 'system');
  const [resolvedTheme, setResolvedTheme] = useState<ResolvedThemeMode>(() =>
    hydrated ? resolveThemeMode(readThemePreference(), readSystemThemeMode()) : 'dark',
  );

  useEffect(() => {
    const syncTheme = () => {
      const nextPreference = document.documentElement.dataset.themePreference;
      const nextTheme = document.documentElement.dataset.theme;

      startTransition(() => {
        if (nextPreference === 'system' || nextPreference === 'light' || nextPreference === 'dark') {
          setThemePreference(nextPreference);
        }
        if (nextTheme === 'light' || nextTheme === 'dark') {
          setResolvedTheme(nextTheme);
        }
      });
    };

    const handleThemeChange = (event: Event) => {
      const detail = (event as CustomEvent<{ themeMode?: ResolvedThemeMode; themePreference?: ThemePreference }>).detail;
      startTransition(() => {
        if (detail?.themePreference) setThemePreference(detail.themePreference);
        if (detail?.themeMode) setResolvedTheme(detail.themeMode);
      });
    };

    syncTheme();
    window.addEventListener('lcc:theme-change', handleThemeChange);

    const observer = new MutationObserver(syncTheme);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme', 'data-theme-preference'],
    });

    return () => {
      window.removeEventListener('lcc:theme-change', handleThemeChange);
      observer.disconnect();
    };
  }, []);

  return {
    themePreference,
    themeMode: resolvedTheme,
    resolvedTheme,
    isLightTheme: resolvedTheme === 'light',
  };
}

export function useThemePreferenceWriter() {
  return {
    applyThemePreference: (preference: ThemePreference) => {
      const resolved = resolveThemeMode(preference, readSystemThemeMode());
      try { window.localStorage.setItem(THEME_STORAGE_KEY, preference); } catch {}
      applyResolvedThemeToDocument(resolved, preference);
      window.dispatchEvent(
        new CustomEvent('lcc:theme-change', {
          detail: { themeMode: resolved, themePreference: preference },
        }),
      );
    },
  };
}
