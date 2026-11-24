import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import {
  getStoredThemeMode,
  resolveTheme,
  applyTheme,
  setThemeMode,
  initTheme,
  THEME_STORAGE_KEY,
} from './themeService';

describe('themeService', () => {
  let listeners: ((e: MediaQueryListEvent) => void)[] = [];
  let matchesDark = false;

  beforeEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute('data-theme');
    document.documentElement.removeAttribute('data-theme-mode');
    listeners = [];
    matchesDark = false;

    // Mock matchMedia
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: matchesDark,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn((_event: string, callback: (e: any) => void) => {
        listeners.push(callback);
      }),
      removeEventListener: vi.fn((_event: string, callback: (e: any) => void) => {
        listeners = listeners.filter((cb) => cb !== callback);
      }),
      dispatchEvent: vi.fn(),
    }));
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('defaults to "light" theme mode on first launch when no preference is stored', () => {
    expect(getStoredThemeMode()).toBe('light');
  });

  it('reads stored preference correctly from localStorage', () => {
    localStorage.setItem(THEME_STORAGE_KEY, 'dark');
    expect(getStoredThemeMode()).toBe('dark');

    localStorage.setItem(THEME_STORAGE_KEY, 'auto');
    expect(getStoredThemeMode()).toBe('auto');

    localStorage.setItem(THEME_STORAGE_KEY, 'light');
    expect(getStoredThemeMode()).toBe('light');

    localStorage.setItem(THEME_STORAGE_KEY, 'invalid-value');
    expect(getStoredThemeMode()).toBe('light');
  });

  it('resolves explicit light and dark modes directly', () => {
    expect(resolveTheme('light')).toBe('light');
    expect(resolveTheme('dark')).toBe('dark');
  });

  it('resolves auto mode according to OS media query prefers-color-scheme', () => {
    matchesDark = false;
    expect(resolveTheme('auto')).toBe('light');

    matchesDark = true;
    expect(resolveTheme('auto')).toBe('dark');
  });

  it('applyTheme updates documentElement data-theme and data-theme-mode', () => {
    applyTheme('dark');
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    expect(document.documentElement.getAttribute('data-theme-mode')).toBe('dark');

    applyTheme('light');
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
    expect(document.documentElement.getAttribute('data-theme-mode')).toBe('light');
  });

  it('setThemeMode updates localStorage and applies theme immediately', () => {
    const resolved = setThemeMode('dark');
    expect(resolved).toBe('dark');
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
  });

  it('initTheme applies stored theme and returns cleanup for media listener', () => {
    localStorage.setItem(THEME_STORAGE_KEY, 'auto');
    matchesDark = true;

    const onThemeChange = vi.fn();
    const cleanup = initTheme(onThemeChange);

    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    expect(onThemeChange).toHaveBeenCalledWith('dark', 'auto');

    // Trigger media query change event to light mode
    matchesDark = false;
    for (const listener of listeners) {
      listener({ matches: false } as MediaQueryListEvent);
    }

    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
    expect(onThemeChange).toHaveBeenCalledWith('light', 'auto');

    // Cleanup removes listener
    cleanup();
    expect(listeners.length).toBe(0);
  });

  it('does not alter data-theme on OS media change if mode is explicitly light or dark', () => {
    localStorage.setItem(THEME_STORAGE_KEY, 'light');
    matchesDark = false;

    const onThemeChange = vi.fn();
    initTheme(onThemeChange);

    expect(document.documentElement.getAttribute('data-theme')).toBe('light');

    // OS changes to dark mode
    matchesDark = true;
    for (const listener of listeners) {
      listener({ matches: true } as MediaQueryListEvent);
    }

    // Since stored mode is light, data-theme should stay light
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
  });
});
