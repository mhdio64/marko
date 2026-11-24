import React, { useEffect, useState } from 'react';
import {
  ThemeMode,
  ResolvedTheme,
  getStoredThemeMode,
  resolveTheme,
  setThemeMode as persistThemeMode,
  initTheme,
} from '../services/themeService';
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
        <svg
          className="theme-btn-icon"
          viewBox="0 0 16 16"
          width="14"
          height="14"
          fill="currentColor"
          aria-hidden="true"
        >
          <path d="M8 12a4 4 0 1 1 0-8 4 4 0 0 1 0 8Zm0-1.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Zm5.657-8.157a.75.75 0 0 1 0 1.06l-.707.708a.75.75 0 0 1-1.06-1.061l.707-.707a.75.75 0 0 1 1.06 0Zm-9.193 9.192a.75.75 0 0 1 0 1.061l-.707.707a.75.75 0 0 1-1.06-1.06l.707-.708a.75.75 0 0 1 1.06 0ZM8 0a.75.75 0 0 1 .75.75v1a.75.75 0 0 1-1.5 0v-1A.75.75 0 0 1 8 0ZM8 13.5a.75.75 0 0 1 .75.75v1a.75.75 0 0 1-1.5 0v-1a.75.75 0 0 1 .75-.75ZM2.464 2.464a.75.75 0 0 1 1.06 0l.708.708a.75.75 0 0 1-1.06 1.06l-.708-.707a.75.75 0 0 1 0-1.061Zm9.193 9.193a.75.75 0 0 1 1.06 0l.708.707a.75.75 0 0 1-1.06 1.06l-.708-.707a.75.75 0 0 1 0-1.06ZM0 8a.75.75 0 0 1 .75-.75h1a.75.75 0 0 1 0 1.5h-1A.75.75 0 0 1 0 8Zm13.5 0a.75.75 0 0 1 .75-.75h1a.75.75 0 0 1 0 1.5h-1a.75.75 0 0 1-.75-.75Z" />
        </svg>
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
        <svg
          className="theme-btn-icon"
          viewBox="0 0 16 16"
          width="14"
          height="14"
          fill="currentColor"
          aria-hidden="true"
        >
          <path d="M9.598 1.591a.749.749 0 0 1 .785-.175 7.001 7.001 0 1 1-8.967 8.967.75.75 0 0 1 .961-.96 5.5 5.5 0 0 0 7.046-7.046.75.75 0 0 1 .175-.786Zm1.616 1.945a7 7 0 0 1-7.67 7.67 8.501 8.501 0 1 0 7.67-7.67Z" />
        </svg>
        <span className="theme-btn-label">Dark</span>
      </button>

      <button
        type="button"
        className={`theme-btn ${mode === 'auto' ? 'is-active' : ''}`}
        aria-pressed={mode === 'auto'}
        aria-label="Auto (Sync with OS)"
        title="Sync with OS (Auto)"
        onClick={() => handleSelect('auto')}
      >
        <svg
          className="theme-btn-icon"
          viewBox="0 0 16 16"
          width="14"
          height="14"
          fill="currentColor"
          aria-hidden="true"
        >
          <path d="M1.75 2.5h12.5a.25.25 0 0 1 .25.25v7.5a.25.25 0 0 1-.25.25H1.75a.25.25 0 0 1-.25-.25v-7.5a.25.25 0 0 1 .25-.25ZM0 2.75C0 1.784.784 1 1.75 1h12.5c.966 0 1.75.784 1.75 1.75v7.5A1.75 1.75 0 0 1 14.25 12H9v1.25l1.83.61a.75.75 0 0 1-.48 1.42l-2.09-.7a.75.75 0 0 1-.51-.71V12H1.75A1.75 1.75 0 0 1 0 10.25v-7.5ZM7.5 12v1.87l-.25.08a.75.75 0 0 1-.48-1.42l.73-.24V12Z" />
        </svg>
        <span className="theme-btn-label">Auto</span>
      </button>
    </div>
  );
};
