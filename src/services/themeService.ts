export type ThemeMode = 'light' | 'dark' | 'auto';
export type ResolvedTheme = 'light' | 'dark';

export const THEME_STORAGE_KEY = 'marko-theme-mode';

/**
 * Returns stored theme preference from localStorage.
 * Defaults to 'light' (GitHub Light) on first launch.
 */
export function getStoredThemeMode(): ThemeMode {
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    if (stored === 'light' || stored === 'dark' || stored === 'auto') {
      return stored;
    }
  } catch {
    // localStorage may be restricted or unavailable
  }
  return 'light';
}

/**
 * Checks system OS preference via prefers-color-scheme media query.
 */
export function getSystemTheme(): ResolvedTheme {
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    return mq.matches ? 'dark' : 'light';
  }
  return 'light';
}

/**
 * Resolves a ThemeMode ('light', 'dark', 'auto') to an actual theme ('light' or 'dark').
 */
export function resolveTheme(mode: ThemeMode): ResolvedTheme {
  if (mode === 'auto') {
    return getSystemTheme();
  }
  return mode;
}

/**
 * Applies the given theme mode by updating data-theme and data-theme-mode on <html>.
 */
export function applyTheme(mode: ThemeMode): ResolvedTheme {
  const resolved = resolveTheme(mode);
  if (typeof document !== 'undefined') {
    document.documentElement.setAttribute('data-theme', resolved);
    document.documentElement.setAttribute('data-theme-mode', mode);
  }
  return resolved;
}

/**
 * Persists theme mode to localStorage and applies it to the document.
 */
export function setThemeMode(mode: ThemeMode): ResolvedTheme {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, mode);
  } catch {
    // Ignore storage errors
  }
  return applyTheme(mode);
}

/**
 * Initializes theme on startup and listens for OS theme changes when in 'auto' mode.
 * Returns a cleanup unsubscribe function.
 */
export function initTheme(
  onThemeChange?: (resolved: ResolvedTheme, mode: ThemeMode) => void
): () => void {
  const initialMode = getStoredThemeMode();
  const initialResolved = applyTheme(initialMode);
  onThemeChange?.(initialResolved, initialMode);

  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return () => {};
  }

  const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
  const listener = () => {
    const currentMode = getStoredThemeMode();
    if (currentMode === 'auto') {
      const resolved = applyTheme('auto');
      onThemeChange?.(resolved, 'auto');
    }
  };

  if (typeof mediaQuery.addEventListener === 'function') {
    mediaQuery.addEventListener('change', listener);
    return () => mediaQuery.removeEventListener('change', listener);
  } else if (typeof (mediaQuery as any).addListener === 'function') {
    (mediaQuery as any).addListener(listener);
    return () => (mediaQuery as any).removeListener(listener);
  }

  return () => {};
}
