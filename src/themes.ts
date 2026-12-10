import type { ThemeId } from './types';

export interface ThemeMeta {
  id: ThemeId;
  isDark: boolean;
  labelKey:
    | 'themeName_medicalTeal'
    | 'themeName_cleanWhiteGreen'
    | 'themeName_royalBlue'
    | 'themeName_warmSandEmerald'
    | 'themeName_midnightGold';
  bg: string;
  card: string;
  border: string;
  text: string;
  muted: string;
  accent: string;
  onAccent: string;
}

export const DEFAULT_THEME_ID: ThemeId = 'medical-teal';

export const APP_THEMES: ThemeMeta[] = [
  {
    id: 'medical-teal',
    isDark: true,
    labelKey: 'themeName_medicalTeal',
    bg: '#0B1220',
    card: '#121B2E',
    border: '#1E2A44',
    text: '#E6EDF7',
    muted: '#8FA0BA',
    accent: '#14B8A6',
    onAccent: '#04342C',
  },
  {
    id: 'clean-white-green',
    isDark: false,
    labelKey: 'themeName_cleanWhiteGreen',
    bg: '#FFFFFF',
    card: '#F3F7F4',
    border: '#DDE7E0',
    text: '#14301F',
    muted: '#5F7568',
    accent: '#16A34A',
    onAccent: '#FFFFFF',
  },
  {
    id: 'royal-blue',
    isDark: false,
    labelKey: 'themeName_royalBlue',
    bg: '#F4F8FD',
    card: '#FFFFFF',
    border: '#D6E4F5',
    text: '#0C2A4D',
    muted: '#5B7391',
    accent: '#1D6FD6',
    onAccent: '#FFFFFF',
  },
  {
    id: 'warm-sand-emerald',
    isDark: false,
    labelKey: 'themeName_warmSandEmerald',
    bg: '#FAF6EF',
    card: '#FFFFFF',
    border: '#EADFCB',
    text: '#2B2418',
    muted: '#85775F',
    accent: '#0F766E',
    onAccent: '#FFFFFF',
  },
  {
    id: 'midnight-gold',
    isDark: true,
    labelKey: 'themeName_midnightGold',
    bg: '#0E0E10',
    card: '#18181B',
    border: '#2A2A2F',
    text: '#F5F1E6',
    muted: '#A39E8F',
    accent: '#D4A537',
    onAccent: '#2A1E03',
  },
];

export function isValidThemeId(val: unknown): val is ThemeId {
  return APP_THEMES.some((t) => t.id === val);
}

export function getThemeMeta(id: ThemeId): ThemeMeta {
  return APP_THEMES.find((t) => t.id === id) ?? APP_THEMES[0];
}
