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

  it('renders all three theme buttons (Light, Dark, Auto)', () => {
    render(<ThemeToggle />);

    expect(screen.getByRole('button', { name: /light/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /dark/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /auto/i })).toBeInTheDocument();
  });

  it('defaults to light theme active on first launch', () => {
    render(<ThemeToggle />);

    const lightBtn = screen.getByRole('button', { name: /light/i });
    expect(lightBtn).toHaveAttribute('aria-pressed', 'true');
    expect(lightBtn.className).toContain('is-active');

    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
  });

  it('switches to dark theme when Dark button is clicked', () => {
    const handleThemeChange = vi.fn();
    render(<ThemeToggle onThemeChange={handleThemeChange} />);

    const darkBtn = screen.getByRole('button', { name: /dark/i });
    fireEvent.click(darkBtn);

    expect(darkBtn).toHaveAttribute('aria-pressed', 'true');
    expect(darkBtn.className).toContain('is-active');
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');
    expect(handleThemeChange).toHaveBeenCalledWith('dark', 'dark');
  });

  it('switches to light theme when Light button is clicked', () => {
    localStorage.setItem(THEME_STORAGE_KEY, 'dark');
    render(<ThemeToggle />);

    const lightBtn = screen.getByRole('button', { name: /light/i });
    fireEvent.click(lightBtn);

    expect(lightBtn).toHaveAttribute('aria-pressed', 'true');
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('light');
  });

  it('switches to auto mode and resolves to OS preference', () => {
    matchesDark = true;
    render(<ThemeToggle />);

    const autoBtn = screen.getByRole('button', { name: /auto/i });
    fireEvent.click(autoBtn);

    expect(autoBtn).toHaveAttribute('aria-pressed', 'true');
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('auto');
  });
});
