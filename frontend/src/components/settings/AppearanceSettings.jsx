import React from 'react';
import { Palette, Type, Sun, Moon, Check, Sparkles } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';

const AppearanceSettings = () => {
  const { theme, setTheme, accent, setAccent, fontSize, setFontSize, fontStyle, setFontStyle } = useTheme();

  const themes = [
    {
      id: 'light',
      label: 'Light',
      icon: Sun,
      preview: { bg: 'bg-slate-100', sidebar: 'bg-teal-800', card: 'bg-white', bar1: 'bg-slate-200', bar2: 'bg-slate-200' },
    },
    {
      id: 'dark',
      label: 'Dark',
      icon: Moon,
      preview: { bg: 'bg-slate-900', sidebar: 'bg-teal-950', card: 'bg-slate-800', bar1: 'bg-slate-600', bar2: 'bg-slate-700' },
    },
  ];

  const accents = [
    { id: 'teal',    color: '#14b8a6', label: 'Teal',    tailwind: 'bg-teal-500'    },
    { id: 'indigo',  color: '#6366f1', label: 'Indigo',  tailwind: 'bg-indigo-500'  },
    { id: 'rose',    color: '#f43f5e', label: 'Rose',    tailwind: 'bg-rose-500'    },
    { id: 'amber',   color: '#f59e0b', label: 'Amber',   tailwind: 'bg-amber-500'   },
    { id: 'blue',    color: '#3b82f6', label: 'Blue',    tailwind: 'bg-blue-500'    },
    { id: 'violet',  color: '#8b5cf6', label: 'Violet',  tailwind: 'bg-violet-500'  },
    { id: 'emerald', color: '#10b981', label: 'Emerald', tailwind: 'bg-emerald-500' },
  ];

  const fontSizes = [
    { id: 'small',  label: 'Aa', desc: 'Small',  style: { fontSize: '0.8rem'  } },
    { id: 'medium', label: 'Aa', desc: 'Medium', style: { fontSize: '1.1rem'  } },
    { id: 'large',  label: 'Aa', desc: 'Large',  style: { fontSize: '1.5rem'  } },
  ];

  const fontStyles = [
    {
      id: 'inter',
      label: 'Inter',
      desc: 'Clean & Modern',
      sample: 'The quick brown fox',
      style: { fontFamily: "'Inter', sans-serif" },
    },
    {
      id: 'poppins',
      label: 'Poppins',
      desc: 'Rounded & Friendly',
      sample: 'The quick brown fox',
      style: { fontFamily: "'Poppins', sans-serif" },
    },
    {
      id: 'roboto',
      label: 'Roboto',
      desc: 'Professional & Clear',
      sample: 'The quick brown fox',
      style: { fontFamily: "'Roboto', sans-serif" },
    },
    {
      id: 'nunito',
      label: 'Nunito',
      desc: 'Soft & Playful',
      sample: 'The quick brown fox',
      style: { fontFamily: "'Nunito', sans-serif" },
    },
    {
      id: 'opensans',
      label: 'Open Sans',
      desc: 'Neutral & Readable',
      sample: 'The quick brown fox',
      style: { fontFamily: "'Open Sans', sans-serif" },
    },
    {
      id: 'lato',
      label: 'Lato',
      desc: 'Elegant & Balanced',
      sample: 'The quick brown fox',
      style: { fontFamily: "'Lato', sans-serif" },
    },
  ];

  return (
    <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 space-y-10">
      <div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">Appearance</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Customize the interface, colors, text size, and font style. Changes apply instantly.
        </p>
      </div>

      {/* ── Theme Mode ── */}
      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-200 flex items-center gap-2">
          <Moon className="w-4 h-4 text-[var(--primary-light)]" /> Theme Mode
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {themes.map((t) => {
            const Icon = t.icon;
            const isActive = theme === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setTheme(t.id)}
                aria-pressed={isActive}
                className={`relative group p-4 rounded-2xl border-2 transition-all duration-200 text-left ${
                  isActive
                    ? 'border-[var(--primary-light)] bg-[var(--primary-soft)] shadow-md'
                    : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 hover:shadow-sm'
                }`}
              >
                {isActive && (
                  <span className="absolute top-3 right-3 bg-[var(--primary-light)] text-white rounded-full p-0.5 shadow-sm">
                    <Check className="w-3 h-3" />
                  </span>
                )}
                <div className={`w-full h-20 rounded-lg mb-3 overflow-hidden flex ${t.preview.bg}`}>
                  <div className={`w-6 h-full flex-shrink-0 ${t.preview.sidebar}`} />
                  <div className={`flex-1 p-2 flex flex-col gap-1.5 ${t.preview.card}`}>
                    <div className={`h-2 w-3/4 rounded-sm ${t.preview.bar1}`} />
                    <div className={`h-1.5 w-1/2 rounded-sm ${t.preview.bar2}`} />
                    <div className={`h-1.5 w-2/3 rounded-sm mt-auto ${t.preview.bar2}`} />
                  </div>
                </div>
                <p className={`text-sm font-semibold flex items-center gap-2 ${
                  isActive ? 'text-[var(--primary)]' : 'text-slate-700 dark:text-slate-300'
                }`}>
                  <Icon className="w-4 h-4" /> {t.label}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      <div className="h-px bg-slate-200 dark:bg-slate-700" />

      {/* ── Accent Color ── */}
      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-200 flex items-center gap-2">
          <Palette className="w-4 h-4 text-[var(--primary-light)]" /> Accent Color
        </h3>
        <div className="flex gap-3 flex-wrap">
          {accents.map((c) => {
            const isActive = accent === c.id;
            return (
              <button
                key={c.id}
                onClick={() => setAccent(c.id)}
                title={c.label}
                aria-label={`Set accent to ${c.label}`}
                aria-pressed={isActive}
                style={{ backgroundColor: c.color, ...(isActive ? { boxShadow: `0 0 0 4px ${c.color}40`, outline: 'none' } : {}) }}
                className={`relative w-11 h-11 rounded-full flex items-center justify-center transition-all duration-200 shadow-md ${
                  isActive
                    ? 'ring-4 ring-offset-2 ring-offset-white dark:ring-offset-slate-900 scale-110 shadow-lg'
                    : 'hover:scale-110 opacity-70 hover:opacity-100'
                }`}
              >
                {isActive && <Check className="w-5 h-5 text-white drop-shadow" />}
              </button>
            );
          })}
        </div>
        {/* Live preview strip */}
        <div className="flex items-center gap-3 mt-2 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
          <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">Preview:</span>
          <button
            className="px-3 py-1.5 rounded-lg text-white text-xs font-semibold shadow-sm transition"
            style={{ backgroundColor: accents.find(a => a.id === accent)?.color || '#14b8a6' }}
          >
            Button
          </button>
          <span
            className="text-xs font-semibold underline cursor-pointer transition"
            style={{ color: accents.find(a => a.id === accent)?.color || '#14b8a6' }}
          >
            Link text
          </span>
          <div
            className="w-6 h-6 rounded-lg shadow-sm"
            style={{ backgroundColor: accents.find(a => a.id === accent)?.color || '#14b8a6', opacity: 0.2 }}
          />
          <span className="ml-auto text-xs font-semibold capitalize text-slate-700 dark:text-slate-200">
            {accents.find(a => a.id === accent)?.label}
          </span>
        </div>
        <p className="text-xs text-slate-400 dark:text-slate-500">
          Accent color affects buttons, links, and active states throughout the app.
        </p>
      </div>

      <div className="h-px bg-slate-200 dark:bg-slate-700" />

      {/* ── Font Size ── */}
      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-200 flex items-center gap-2">
          <Type className="w-4 h-4 text-[var(--primary-light)]" /> Font Size
        </h3>
        <div className="flex gap-4">
          {fontSizes.map((f) => {
            const isActive = fontSize === f.id;
            return (
              <button
                key={f.id}
                onClick={() => setFontSize(f.id)}
                aria-pressed={isActive}
                className={`flex-1 p-4 rounded-xl border-2 transition-all duration-200 flex flex-col items-center gap-2 ${
                  isActive
                    ? 'border-[var(--primary-light)] bg-[var(--primary-soft)] text-[var(--primary)] shadow-sm'
                    : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 text-slate-700 dark:text-slate-300'
                }`}
              >
                <span className="font-bold leading-none" style={f.style}>{f.label}</span>
                <span className="text-xs text-slate-500 dark:text-slate-400">{f.desc}</span>
                {isActive && <Check className="w-3.5 h-3.5" style={{ color: 'var(--primary-light)' }} />}
              </button>
            );
          })}
        </div>
        <p className="text-xs text-slate-400 dark:text-slate-500">
          Changes apply immediately and are saved for your next visit.
        </p>
      </div>

      <div className="h-px bg-slate-200 dark:bg-slate-700" />

      {/* ── Font Style ── */}
      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-200 flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-[var(--primary-light)]" /> Font Style
        </h3>
        <p className="text-xs text-slate-400 dark:text-slate-500 -mt-2">
          Choose the typeface used across the entire application.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {fontStyles.map((f) => {
            const isActive = fontStyle === f.id;
            return (
              <button
                key={f.id}
                onClick={() => setFontStyle(f.id)}
                aria-pressed={isActive}
                className={`relative p-4 rounded-2xl border-2 text-left transition-all duration-200 group ${
                  isActive
                    ? 'border-[var(--primary-light)] bg-[var(--primary-soft)] shadow-md'
                    : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 hover:shadow-sm bg-white dark:bg-slate-800/30'
                }`}
              >
                {isActive && (
                  <span className="absolute top-3 right-3 flex items-center justify-center w-5 h-5 rounded-full text-white shadow-sm"
                    style={{ backgroundColor: 'var(--primary-light)' }}>
                    <Check className="w-3 h-3" />
                  </span>
                )}
                {/* Font name in its own typeface */}
                <p
                  className="text-base font-bold text-slate-800 dark:text-white leading-tight mb-1"
                  style={f.style}
                >
                  {f.label}
                </p>
                {/* Sample text in the font */}
                <p
                  className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed truncate"
                  style={f.style}
                >
                  {f.sample}
                </p>
                {/* Description badge */}
                <span className={`mt-2 inline-block text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                  isActive
                    ? 'text-white'
                    : 'text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-700'
                }`}
                  style={isActive ? { backgroundColor: 'var(--primary-light)' } : {}}
                >
                  {f.desc}
                </span>
              </button>
            );
          })}
        </div>
        <p className="text-xs text-slate-400 dark:text-slate-500">
          Font change applies instantly to all text across the app and is remembered on your next visit.
        </p>
      </div>
    </div>
  );
};

export default AppearanceSettings;
