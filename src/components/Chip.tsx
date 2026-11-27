/**
 * Chip — selectable pill (quality-pref chips A3, category filters) and a plain
 * label pill. `selected` flips to the brand fill.
 */
import React from 'react';
import { Pressable, View, type ViewStyle } from 'react-native';
import { useTheme } from '../theme';
import { Text } from './Text';

interface Props {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  leading?: React.ReactNode;
  style?: ViewStyle;
}

export function Chip({ label, selected = false, onPress, leading, style }: Props) {
  const t = useTheme();
  const body: ViewStyle = {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: t.spacing.md,
    paddingVertical: t.spacing.sm,
    borderRadius: t.radius.pill,
    borderWidth: 1,
    backgroundColor: selected ? t.colors.brand : t.colors.surface,
    borderColor: selected ? t.colors.brand : t.colors.borderStrong,
  };
  const content = (
    <>
      {leading ? <View style={{ marginRight: t.spacing.xs }}>{leading}</View> : null}
      <Text variant="label" color={selected ? 'onBrand' : 'textMuted'}>
        {label}
      </Text>
    </>
  );
  if (!onPress) return <View style={[body, style]}>{content}</View>;
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [body, { opacity: pressed ? 0.85 : 1 }, style]}>
      {content}
    </Pressable>
  );
}
