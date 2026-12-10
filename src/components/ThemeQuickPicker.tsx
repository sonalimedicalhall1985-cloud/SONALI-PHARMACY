import React, { useEffect, useRef, useState } from 'react';
import { Check, Palette } from 'lucide-react';
import { translate } from '../locales';
import { APP_THEMES } from '../themes';
import type { AppLanguage, ThemeId } from '../types';

interface ThemeQuickPickerProps {
  language: AppLanguage;
  theme: ThemeId;
  onSelectTheme: (themeId: ThemeId) => void;
}

export const ThemeQuickPicker: React.FC<ThemeQuickPickerProps> = ({
  language,
  theme,
  onSelectTheme,
}) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;

    const handleOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };

    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={translate(language, 'toggleTheme')}
        aria-expanded={open}
        aria-haspopup="menu"
        className="min-h-12 min-w-12 rounded-[12px] border border-transparent hover:border-app-border hover:bg-app-card text-app-text flex items-center justify-center transition-all duration-150 cursor-pointer"
      >
        <Palette className="w-5 h-5" aria-hidden="true" />
      </button>

      {open && (
        <div
          role="menu"
          aria-label={translate(language, 'quickThemeTitle')}
          className="absolute right-0 mt-2 w-64 rounded-[14px] border border-app-border bg-app-card p-2 app-float z-50 space-y-1"
        >
          <p className="px-3 py-1.5 text-xs font-semibold text-app-muted">
            {translate(language, 'quickThemeTitle')}
          </p>
          {APP_THEMES.map((item) => {
            const isSelected = item.id === theme;
            return (
              <button
                key={item.id}
                type="button"
                role="menuitemradio"
                aria-checked={isSelected}
                onClick={() => {
                  onSelectTheme(item.id);
                  setOpen(false);
                }}
                className={`w-full min-h-12 px-3 rounded-[10px] flex items-center justify-between gap-3 text-left text-sm transition-colors duration-150 cursor-pointer ${
                  isSelected
                    ? 'bg-app-accent-soft text-app-accent font-semibold'
                    : 'text-app-text hover:bg-app-subtle font-medium'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="w-5 h-5 rounded-full border shrink-0 flex items-center justify-center"
                    style={{ backgroundColor: item.bg, borderColor: item.border }}
                    aria-hidden="true"
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: item.accent }}
                    />
                  </span>
                  <span className="truncate">{translate(language, item.labelKey)}</span>
                </span>
                {isSelected && <Check className="w-4 h-4 shrink-0" aria-hidden="true" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
