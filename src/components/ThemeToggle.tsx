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

  const handleCycle = () => {
    const nextMode: ThemeMode =
      mode === 'light' ? 'dark' : mode === 'dark' ? 'auto' : 'light';
    const newResolved = persistThemeMode(nextMode);
    setMode(nextMode);
    setResolved(newResolved);
    onThemeChange?.(newResolved, nextMode);
  };

  return (
    <div
      className="marko-theme-toggle"
      role="group"
      aria-label="Theme selection"
    >
      <button
        type="button"
        className="theme-cycle-btn"
        aria-label={`Toggle theme mode (Current: ${mode})`}
        title={`Theme: ${mode} (click to cycle: Light → Dark → Auto)`}
        data-testid="theme-toggle-btn"
        onClick={handleCycle}
      >
        {mode === 'light' ? (
          <Sun size={15} className="theme-btn-icon" />
        ) : mode === 'dark' ? (
          <Moon size={15} className="theme-btn-icon" />
        ) : (
          <Laptop size={15} className="theme-btn-icon" />
        )}
      </button>
    </div>
  );
};
