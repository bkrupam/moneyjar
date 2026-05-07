export const COLORS = {
  bg: '#000000',
  surface: '#1C1C1E',
  border: '#3A3A3C',
  accent: '#00B24C',
  accentDark: '#006B2E',
  accentLight: '#0D2918',
  textPrimary: '#FFFFFF',
  textSecondary: '#828282',
  textMuted: '#636366',
};

// One new note appears every this many seconds, regardless of salary.
// Keeps the jar visually alive during short sessions.
// 120s → 5 notes in 10 min, jar fills in ~7.3 hrs (220 notes × 120s).
export const NOTE_INTERVAL_SECONDS = 120;
export const COIN_RADIUS = 22;
export const COLLECT_THRESHOLD = 0.9;
export const DAYS_IN_MONTH = 30;
export const SECONDS_IN_DAY = 86400;
export const DEFAULT_NOTIFICATION_HOUR = 18;
