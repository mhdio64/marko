import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ThemeToggle } from './ThemeToggle';
import { THEME_STORAGE_KEY } from '../services/themeService';

describe('ThemeToggle', () => {
  let matchesDark = false;

  beforeEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute('data-theme');
    document.documentElement.removeAttribute('data-theme-mode');
    matchesDark = false;

    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: matchesDark,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders single cyclical theme toggle button', () => {
    render(<ThemeToggle />);

    const btn = screen.getByRole('button', { name: /toggle theme/i });
    expect(btn).toBeInTheDocument();
  });

  it('defaults to light theme active on first launch', () => {
    render(<ThemeToggle />);

    const btn = screen.getByRole('button', { name: /toggle theme/i });
    expect(btn).toHaveAttribute('title', expect.stringContaining('light'));
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
  });

  it('cycles theme through light -> dark -> auto -> light on clicks', () => {
    const handleThemeChange = vi.fn();
    render(<ThemeToggle onThemeChange={handleThemeChange} />);

    const btn = screen.getByRole('button', { name: /toggle theme/i });

    // Initial state: light
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');

    // Click 1: light -> dark
    fireEvent.click(btn);
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');
    expect(handleThemeChange).toHaveBeenCalledWith('dark', 'dark');

    // Click 2: dark -> auto
    fireEvent.click(btn);
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('auto');
    expect(handleThemeChange).toHaveBeenCalledWith(expect.any(String), 'auto');

    // Click 3: auto -> light
    fireEvent.click(btn);
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('light');
    expect(handleThemeChange).toHaveBeenCalledWith('light', 'light');
  });

  it('switches to auto mode and resolves to OS preference', () => {
    matchesDark = true;
    localStorage.setItem(THEME_STORAGE_KEY, 'dark');
    render(<ThemeToggle />);

    const btn = screen.getByRole('button', { name: /toggle theme/i });
    // From dark, click once -> auto
    fireEvent.click(btn);

    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('auto');
  });
});
