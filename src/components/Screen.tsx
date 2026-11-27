/**
 * Screen — safe-area aware page container on the theme background.
 * `scroll` wraps children in a ScrollView; otherwise a plain View.
 */
import React from 'react';
import { View, ScrollView, StyleSheet, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme';

interface Props {
  children: React.ReactNode;
  scroll?: boolean;
  padded?: boolean;
  edges?: { top?: boolean; bottom?: boolean };
  style?: ViewStyle;
  contentStyle?: ViewStyle;
}

const s = StyleSheet.create({ fill: { flex: 1 }, grow: { flexGrow: 1 } });

export function Screen({
  children,
  scroll = false,
  padded = true,
  edges = { top: true, bottom: false },
  style,
  contentStyle,
}: Props) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const pad: ViewStyle = {
    paddingTop: edges.top ? insets.top + t.spacing.md : t.spacing.md,
    paddingBottom: edges.bottom ? insets.bottom + t.spacing.md : t.spacing.md,
    paddingHorizontal: padded ? t.spacing.lg : 0,
  };
  const bg = { backgroundColor: t.colors.bg };
  if (scroll) {
    return (
      <View style={[s.fill, bg, style]}>
        <ScrollView
          contentContainerStyle={[s.grow, pad, { gap: t.spacing.md }, contentStyle]}
          keyboardShouldPersistTaps="handled">
          {children}
        </ScrollView>
      </View>
    );
  }
  return <View style={[s.fill, bg, pad, { gap: t.spacing.md }, style]}>{children}</View>;
}
