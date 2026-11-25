import React, { useEffect, useState } from 'react';
import {
  ThemeMode,
  ResolvedTheme,
  getStoredThemeMode,
  resolveTheme,
  setThemeMode as persistThemeMode,
  initTheme,
} from '../services/themeService';
import { Sun, Moon, Laptop } from 'lucide-react';
import './ThemeToggle.css';

export interface ThemeToggleProps {
  onThemeChange?: (resolved: ResolvedTheme, mode: ThemeMode) => void;
}

export const ThemeToggle: React.FC<ThemeToggleProps> = ({ onThemeChange }) => {
  const [mode, setMode] = useState<ThemeMode>(getStoredThemeMode);
  const [, setResolved] = useState<ResolvedTheme>(() =>
    resolveTheme(getStoredThemeMode())
  );

  useEffect(() => {
    const cleanup = initTheme((newResolved, newMode) => {
      setResolved(newResolved);
      setMode(newMode);
      onThemeChange?.(newResolved, newMode);
    });
    return cleanup;
  }, [onThemeChange]);

  const handleSelect = (newMode: ThemeMode) => {
    const newResolved = persistThemeMode(newMode);
    setMode(newMode);
    setResolved(newResolved);
    onThemeChange?.(newResolved, newMode);
  };

  return (
    <div
      className="marko-theme-toggle"
      role="group"
      aria-label="Theme selection"
    >
      <button
        type="button"
        className={`theme-btn ${mode === 'light' ? 'is-active' : ''}`}
        aria-pressed={mode === 'light'}
        aria-label="Light theme"
        title="Light theme"
        onClick={() => handleSelect('light')}
      >
        <Sun size={13} className="theme-btn-icon" />
        <span className="theme-btn-label">Light</span>
      </button>

      <button
        type="button"
        className={`theme-btn ${mode === 'dark' ? 'is-active' : ''}`}
        aria-pressed={mode === 'dark'}
        aria-label="Dark theme"
        title="Dark theme"
        onClick={() => handleSelect('dark')}
      >
        <Moon size={13} className="theme-btn-icon" />
        <span className="theme-btn-label">Dark</span>
      </button>

      <button
        type="button"
        className={`theme-btn ${mode === 'auto' ? 'is-active' : ''}`}
        aria-pressed={mode === 'auto'}
        aria-label="Auto theme (Sync with OS)"
        title="Auto theme (Sync with OS)"
        onClick={() => handleSelect('auto')}
      >
        <Laptop size={13} className="theme-btn-icon" />
        <span className="theme-btn-label">Auto</span>
      </button>
    </div>
  );
};
