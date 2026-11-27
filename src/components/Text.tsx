/**
 * Themed Text. Pick a typographic `variant` (token) and a semantic `color`
 * (token key) — never pass raw hex or font sizes.
 */
import React from 'react';
import { Text as RNText, type TextProps, type TextStyle } from 'react-native';
import { useTheme, type AppColors } from '../theme';
import type { TypeToken } from '../theme/typography';

interface Props extends TextProps {
  variant?: TypeToken;
  color?: keyof AppColors;
  align?: TextStyle['textAlign'];
  weightColor?: string; // escape hatch for a computed color (still token-derived)
}

export function Text({
  variant = 'body',
  color = 'text',
  align,
  weightColor,
  style,
  ...rest
}: Props) {
  const t = useTheme();
  return (
    <RNText
      {...rest}
      style={[
        t.type[variant],
        { color: weightColor ?? t.colors[color] },
        align ? { textAlign: align } : null,
        style,
      ]}
    />
  );
}
