/**
 * MilJaega color tokens — teal brand.
 * Single source of truth for color. NO hardcoded colors anywhere else.
 * Hex values are taken 1:1 from the MilJaega design (A0–A17 / B1–B9).
 * Both the customer and shop apps use the light teal chrome; the shop app is
 * distinguished per-screen by a dark-teal header bar (`brandDark`), not a dark
 * theme — so its tokens differ from the customer app only in `bg`.
 */
export const palette = {
  // Teal brand ramp (design)
  teal900: '#07231D', // deepest teal — logo text on bright badges
  teal800: '#083F38',
  teal700: '#0A5C51', // brandDark — shop header bar, pressed states
  teal600: '#0C6A5E',
  teal500: '#0F7B6C', // primary brand
  teal400: '#12B896', // bright accent — badges, logo squares, trust
  teal300: '#7ACFC0',
  teal200: '#CDE7E0', // soft teal border
  teal100: '#E7F3F0', // brandSoft surface
  teal50: '#F3FAF8', // brandSofter

  // Neutrals (design — greenish grey)
  ink900: '#14231F', // primary text
  ink700: '#2C3A36',
  ink500: '#5C6B67', // muted text
  ink400: '#93A29D', // faint text
  ink300: '#B7C7C2',
  ink200: '#C6D2CE', // strong border
  ink100: '#E6ECEA', // standard border
  ink50: '#EFF4F2', // customer app background
  white: '#FFFFFF',
  black: '#000000',

  // Semantic accents (design)
  amber500: '#E0A32B', // "can arrange" / sourcing
  amber700: '#B0771A', // amber text
  amber100: '#FBEFD8',
  green600: '#167C4A', // success / escrow released
  green100: '#E1F1E7',
  red600: '#B04336', // error / dispute / refund
  red100: '#F7E2DF',
  blue600: '#3B7DD8', // info
  blue100: '#E7EFFB',

  // Bright accent highlight
  accent: '#12B896',
} as const;

/** Light theme — customer app. */
export const lightColors = {
  brand: palette.teal500,
  brandDark: palette.teal700,
  brandSoft: palette.teal100,
  brandSofter: palette.teal50,
  onBrand: palette.white,

  bg: palette.ink50,
  surface: palette.white,
  surfaceAlt: palette.teal50,
  border: palette.ink100,
  borderStrong: palette.ink200,

  text: palette.ink900,
  textMuted: palette.ink500,
  textFaint: palette.ink400,
  onDark: palette.white,

  success: palette.green600,
  successSoft: palette.green100,
  warning: palette.amber500,
  warningSoft: palette.amber100,
  danger: palette.red600,
  dangerSoft: palette.red100,
  info: palette.blue600,
  infoSoft: palette.blue100,
  accent: palette.accent,
} as const;

/**
 * Shop app — same light teal chrome as the customer app; the only theme-level
 * difference is a very slightly cooler background. The dark-teal header bar is
 * applied per shop screen via `brandDark`.
 */
export const shopColors = {
  ...lightColors,
  bg: '#EEF2F1',
} as const;

/** Widened so the shop palette (same keys, different values) also satisfies it. */
export type AppColors = Record<keyof typeof lightColors, string>;
