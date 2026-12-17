import React, { createContext, useContext, useEffect, useState } from 'react';

const ThemeContext = createContext(null);

const STORAGE_KEY    = 'app_theme';
const ACCENT_KEY     = 'app_accent';
const FONT_SIZE_KEY  = 'app_fontSize';
const FONT_STYLE_KEY = 'app_fontStyle';

// ── Accent → full CSS variable map ───────────────────────────────────────────
// Each accent overrides --primary* and --accent-* so every teal-driven UI element
// automatically changes colour when the user picks a new accent.
const ACCENT_VARS = {
  teal: {
    '--primary':        '#006B70',
    '--primary-light':  '#16C4C9',
    '--primary-dark':   '#004F59',
    '--primary-glow':   'rgba(22,196,201,0.20)',
    '--primary-border': 'rgba(0,79,89,0.14)',
    '--primary-soft':   'rgba(22,196,201,0.08)',
    '--accent-500':     '#14b8a6',
    '--accent-600':     '#0d9488',
    '--accent-100':     '#ccfbf1',
    '--accent-50':      '#f0fdfa',
  },
  indigo: {
    '--primary':        '#4338ca',
    '--primary-light':  '#6366f1',
    '--primary-dark':   '#312e81',
    '--primary-glow':   'rgba(99,102,241,0.20)',
    '--primary-border': 'rgba(67,56,202,0.14)',
    '--primary-soft':   'rgba(99,102,241,0.08)',
    '--accent-500':     '#6366f1',
    '--accent-600':     '#4f46e5',
    '--accent-100':     '#e0e7ff',
    '--accent-50':      '#eef2ff',
  },
  rose: {
    '--primary':        '#be123c',
    '--primary-light':  '#f43f5e',
    '--primary-dark':   '#881337',
    '--primary-glow':   'rgba(244,63,94,0.20)',
    '--primary-border': 'rgba(190,18,60,0.14)',
    '--primary-soft':   'rgba(244,63,94,0.08)',
    '--accent-500':     '#f43f5e',
    '--accent-600':     '#e11d48',
    '--accent-100':     '#ffe4e6',
    '--accent-50':      '#fff1f2',
  },
  amber: {
    '--primary':        '#b45309',
    '--primary-light':  '#f59e0b',
    '--primary-dark':   '#78350f',
    '--primary-glow':   'rgba(245,158,11,0.20)',
    '--primary-border': 'rgba(180,83,9,0.14)',
    '--primary-soft':   'rgba(245,158,11,0.08)',
    '--accent-500':     '#f59e0b',
    '--accent-600':     '#d97706',
    '--accent-100':     '#fef3c7',
    '--accent-50':      '#fffbeb',
  },
  blue: {
    '--primary':        '#1d4ed8',
    '--primary-light':  '#3b82f6',
    '--primary-dark':   '#1e3a8a',
    '--primary-glow':   'rgba(59,130,246,0.20)',
    '--primary-border': 'rgba(29,78,216,0.14)',
    '--primary-soft':   'rgba(59,130,246,0.08)',
    '--accent-500':     '#3b82f6',
    '--accent-600':     '#2563eb',
    '--accent-100':     '#dbeafe',
    '--accent-50':      '#eff6ff',
  },
  violet: {
    '--primary':        '#6d28d9',
    '--primary-light':  '#8b5cf6',
    '--primary-dark':   '#4c1d95',
    '--primary-glow':   'rgba(139,92,246,0.20)',
    '--primary-border': 'rgba(109,40,217,0.14)',
    '--primary-soft':   'rgba(139,92,246,0.08)',
    '--accent-500':     '#8b5cf6',
    '--accent-600':     '#7c3aed',
    '--accent-100':     '#ede9fe',
    '--accent-50':      '#f5f3ff',
  },
  emerald: {
    '--primary':        '#047857',
    '--primary-light':  '#10b981',
    '--primary-dark':   '#064e3b',
    '--primary-glow':   'rgba(16,185,129,0.20)',
    '--primary-border': 'rgba(4,120,87,0.14)',
    '--primary-soft':   'rgba(16,185,129,0.08)',
    '--accent-500':     '#10b981',
    '--accent-600':     '#059669',
    '--accent-100':     '#d1fae5',
    '--accent-50':      '#ecfdf5',
  },
};

// ── Font family map ───────────────────────────────────────────────────────────
const FONT_VARS = {
  inter:     "'Inter', 'Segoe UI', sans-serif",
  poppins:   "'Poppins', 'Inter', sans-serif",
  roboto:    "'Roboto', 'Helvetica Neue', sans-serif",
  nunito:    "'Nunito', 'Inter', sans-serif",
  opensans:  "'Open Sans', 'Segoe UI', sans-serif",
  lato:      "'Lato', 'Helvetica Neue', sans-serif",
};

// ── Appliers ─────────────────────────────────────────────────────────────────
function applyTheme(mode) {
  if (mode === 'dark') document.documentElement.classList.add('dark');
  else document.documentElement.classList.remove('dark');
}

function applyAccent(accent) {
  const root = document.documentElement;
  const vars = ACCENT_VARS[accent] || ACCENT_VARS.teal;
  Object.entries(vars).forEach(([k, v]) => root.style.setProperty(k, v));
  // Also keep sidebar background in sync with the dark variant
  root.setAttribute('data-accent', accent);
}

function applyFontSize(size) {
  const root = document.documentElement;
  const map = { small: '13px', medium: '14px', large: '16px' };
  root.style.setProperty('--font-size', map[size] || '14px');
  root.setAttribute('data-font-size', size);
}

function applyFontStyle(style) {
  const root = document.documentElement;
  const family = FONT_VARS[style] || FONT_VARS.inter;
  root.style.setProperty('--font-family', family);
  root.style.fontFamily = family;
  document.body.style.fontFamily = family;
  root.setAttribute('data-font-style', style);
}

// ── Provider ─────────────────────────────────────────────────────────────────
export const ThemeProvider = ({ children }) => {
  const [theme,     setThemeState]     = useState(() => localStorage.getItem(STORAGE_KEY)    || 'light');
  const [accent,    setAccentState]    = useState(() => localStorage.getItem(ACCENT_KEY)     || 'teal');
  const [fontSize,  setFontSizeState]  = useState(() => localStorage.getItem(FONT_SIZE_KEY)  || 'medium');
  const [fontStyle, setFontStyleState] = useState(() => localStorage.getItem(FONT_STYLE_KEY) || 'inter');

  // Apply everything on mount
  useEffect(() => {
    applyTheme(theme);
    applyAccent(accent);
    applyFontSize(fontSize);
    applyFontStyle(fontStyle);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const setTheme = (mode) => {
    setThemeState(mode);
    localStorage.setItem(STORAGE_KEY, mode);
    applyTheme(mode);
  };

  const setAccent = (color) => {
    setAccentState(color);
    localStorage.setItem(ACCENT_KEY, color);
    applyAccent(color);
  };

  const setFontSize = (size) => {
    setFontSizeState(size);
    localStorage.setItem(FONT_SIZE_KEY, size);
    applyFontSize(size);
  };

  const setFontStyle = (style) => {
    setFontStyleState(style);
    localStorage.setItem(FONT_STYLE_KEY, style);
    applyFontStyle(style);
  };

  return (
    <ThemeContext.Provider value={{ theme, setTheme, accent, setAccent, fontSize, setFontSize, fontStyle, setFontStyle }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within a ThemeProvider');
  return ctx;
};
