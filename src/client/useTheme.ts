import { useEffect, useState } from 'react';

type Theme = 'light' | 'dark';
const storageKey = 'suricate-theme';
function storedTheme(): Theme | null {
  try {
    const stored = localStorage.getItem(storageKey);
    return stored === 'light' || stored === 'dark' ? stored : null;
  } catch {
    return null;
  }
}

export function useTheme() {
  const [theme, setTheme] = useState<Theme>('light');
  useEffect(() => {
    const system = window.matchMedia('(prefers-color-scheme: dark)');
    const sync = () => setTheme(storedTheme() ?? (system.matches ? 'dark' : 'light'));
    const storage = (event: StorageEvent) => {
      if (event.key === storageKey || event.key === null) sync();
    };
    sync();
    system.addEventListener('change', sync);
    window.addEventListener('storage', storage);
    return () => {
      system.removeEventListener('change', sync);
      window.removeEventListener('storage', storage);
    };
  }, []);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    const color = document.querySelector('meta[name="theme-color"]');
    if (color instanceof HTMLMetaElement) color.content = theme === 'dark' ? '#101a15' : '#123b2c';
  }, [theme]);
  const toggle = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    try {
      localStorage.setItem(storageKey, next);
    } catch {
      /* Storage may be disabled. */
    }
    setTheme(next);
  };
  return { theme, toggle };
}
