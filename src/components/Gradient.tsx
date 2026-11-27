/**
 * Gradient — a linear-gradient fill rendered with react-native-svg (no extra
 * native dep). Absolutely fills its parent; place as the first child of a
 * position:relative container and put content above it.
 */
import React from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';
import Svg, { Defs, LinearGradient, Stop, Rect } from 'react-native-svg';

interface Props {
  colors: [string, string] | [string, string, string];
  /** gradient angle helper: 'diag' ↘, 'vertical' ↓, 'horizontal' → */
  direction?: 'diag' | 'vertical' | 'horizontal';
  radius?: number;
  style?: ViewStyle;
  children?: React.ReactNode;
}

export function Gradient({ colors, direction = 'diag', radius = 0, style, children }: Props) {
  const coords =
    direction === 'vertical'
      ? { x1: '0', y1: '0', x2: '0', y2: '1' }
      : direction === 'horizontal'
      ? { x1: '0', y1: '0', x2: '1', y2: '0' }
      : { x1: '0', y1: '0', x2: '1', y2: '1' };
  const stops = colors.map((c, i) => (
    <Stop key={i} offset={`${(i / (colors.length - 1)) * 100}%`} stopColor={c} />
  ));
  return (
    <View style={[{ borderRadius: radius, overflow: 'hidden' }, style]}>
      <Svg style={StyleSheet.absoluteFill} width="100%" height="100%">
        <Defs>
          <LinearGradient id="g" {...coords}>{stops}</LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#g)" />
      </Svg>
      {children}
    </View>
  );
}
