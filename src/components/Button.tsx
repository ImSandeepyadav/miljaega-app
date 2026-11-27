/**
 * Button — primary / secondary / ghost / danger, with loading + disabled.
 */
import React from 'react';
import {
  Pressable,
  ActivityIndicator,
  View,
  StyleSheet,
  type ViewStyle,
} from 'react-native';
import { useTheme } from '../theme';
import { Text } from './Text';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';
type Size = 'lg' | 'md' | 'sm';

interface Props {
  label: string;
  onPress?: () => void;
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  leading?: React.ReactNode;
  style?: ViewStyle;
}

const s = StyleSheet.create({
  base: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center' },
});

export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'lg',
  loading = false,
  disabled = false,
  fullWidth = true,
  leading,
  style,
}: Props) {
  const t = useTheme();
  const isDisabled = disabled || loading;

  const height = size === 'lg' ? 52 : size === 'md' ? 44 : 36;
  const padH = size === 'sm' ? t.spacing.md : t.spacing.lg;

  const bg: Record<Variant, string> = {
    primary: t.colors.brand,
    secondary: t.colors.brandSoft,
    ghost: 'transparent',
    danger: t.colors.danger,
  };
  const fg: Record<Variant, keyof typeof t.colors> = {
    primary: 'onBrand',
    secondary: 'brandDark',
    ghost: 'brand',
    danger: 'onBrand',
  };
  const border = variant === 'ghost' ? t.colors.borderStrong : 'transparent';

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      android_ripple={{ color: t.colors.brandDark }}
      style={({ pressed }) => [
        s.base,
        {
          height,
          paddingHorizontal: padH,
          borderRadius: t.radius.md,
          backgroundColor: bg[variant],
          borderWidth: variant === 'ghost' ? 1 : 0,
          borderColor: border,
          opacity: isDisabled ? 0.5 : pressed ? 0.9 : 1,
          alignSelf: fullWidth ? 'stretch' : 'flex-start',
        },
        style,
      ]}>
      {loading ? (
        <ActivityIndicator color={t.colors[fg[variant]]} />
      ) : (
        <View style={s.row}>
          {leading ? <View style={{ marginRight: t.spacing.sm }}>{leading}</View> : null}
          <Text variant="button" color={fg[variant]} style={size === 'sm' ? t.type.label : undefined}>
            {label}
          </Text>
        </View>
      )}
    </Pressable>
  );
}
