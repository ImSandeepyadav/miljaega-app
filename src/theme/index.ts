/**
 * Theme entrypoint. Import `useTheme()` in components; never hardcode values.
 */
import { createContext, useContext } from 'react';
import { lightColors, shopColors, palette, type AppColors } from './colors';
import { type, fonts } from './typography';

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
} as const;

export const radius = {
  sm: 10, // chips, small badges
  md: 13, // buttons, inputs
  lg: 15, // cards
  xl: 20, // sheets, large surfaces
  pill: 999,
} as const;

export const elevation = {
  card: {
    shadowColor: palette.ink900,
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  sheet: {
    shadowColor: palette.ink900,
    shadowOpacity: 0.12,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: -4 },
    elevation: 8,
  },
} as const;

export interface Theme {
  colors: AppColors;
  spacing: typeof spacing;
  radius: typeof radius;
  elevation: typeof elevation;
  type: typeof type;
  fonts: typeof fonts;
  mode: 'customer' | 'shop';
}

export const customerTheme: Theme = {
  colors: lightColors,
  spacing,
  radius,
  elevation,
  type,
  fonts,
  mode: 'customer',
};

export const shopTheme: Theme = {
  colors: shopColors,
  spacing,
  radius,
  elevation,
  type,
  fonts,
  mode: 'shop',
};

export const ThemeContext = createContext<Theme>(customerTheme);

export const useTheme = (): Theme => useContext(ThemeContext);

export { palette, type, fonts };
export type { AppColors };
