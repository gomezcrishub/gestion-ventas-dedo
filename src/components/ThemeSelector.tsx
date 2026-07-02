/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { ThemeId, ThemeConfig } from '../types';
import { THEMES } from '../data/themes';
import { Palette, Play, Check } from 'lucide-react';

interface ThemeSelectorProps {
  currentThemeId: ThemeId;
  onThemeChange: (themeId: ThemeId) => void;
  activeTheme: ThemeConfig;
}

export const ThemeSelector: React.FC<ThemeSelectorProps> = ({
  currentThemeId,
  onThemeChange,
  activeTheme
}) => {
  return (
    <div className="flex gap-2 mb-6" id="theme-selector-minimal">
      {THEMES.map((theme, idx) => {
        const isSelected = theme.id === currentThemeId;
        return (
          <button
            key={theme.id}
            id={`theme-btn-${theme.id}`}
            onClick={() => onThemeChange(theme.id)}
            title={theme.name}
            className={`w-10 h-10 rounded border font-serif font-bold text-sm transition-all flex items-center justify-center cursor-pointer ${
              isSelected
                ? `${theme.accentBg} ${theme.accentText} border-transparent ring-1 ring-black/15 dark:ring-white/15 scale-105`
                : `bg-transparent ${activeTheme.textPrimary} border-black/15 dark:border-white/15 hover:border-black/30 dark:hover:border-white/30`
            }`}
          >
            {idx + 1}
          </button>
        );
      })}
    </div>
  );
};
