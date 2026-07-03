import { useEffect, useState } from 'react';

export type ThemeMode = 'light' | 'dark';

const readThemeMode = (): ThemeMode => {
  if (typeof window === 'undefined') {
    return 'dark';
  }

  return window.localStorage.getItem('lcc-theme-mode') === 'light' ? 'light' : 'dark';
};

export function useThemeMode() {
  const [themeMode, setThemeMode] = useState<ThemeMode>(readThemeMode);

  useEffect(() => {
    const syncTheme = () => {
      const nextTheme = document.documentElement.dataset.theme;
      if (nextTheme === 'light' || nextTheme === 'dark') {
        setThemeMode(nextTheme);
      }
    };

    const handleThemeChange = (event: Event) => {
      const nextMode = (event as CustomEvent<{ themeMode?: ThemeMode }>).detail?.themeMode;
      if (nextMode === 'light' || nextMode === 'dark') {
        setThemeMode(nextMode);
      }
    };

    syncTheme();
    window.addEventListener('lcc:theme-change', handleThemeChange);

    const observer = new MutationObserver(syncTheme);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

    return () => {
      window.removeEventListener('lcc:theme-change', handleThemeChange);
      observer.disconnect();
    };
  }, []);

  return {
    themeMode,
    isLightTheme: themeMode === 'light',
  };
}
