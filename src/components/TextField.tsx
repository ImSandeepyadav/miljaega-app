/**
 * TextField — labeled text input with optional prefix + error, theme-driven.
 */
import React from 'react';
import {
  View,
  TextInput,
  type TextInputProps,
  type KeyboardTypeOptions,
} from 'react-native';
import { useTheme } from '../theme';
import { Text } from './Text';

interface Props extends Omit<TextInputProps, 'style'> {
  label?: string;
  prefix?: string;
  error?: string;
  keyboardType?: KeyboardTypeOptions;
}

export function TextField({ label, prefix, error, ...input }: Props) {
  const t = useTheme();
  return (
    <View style={{ gap: t.spacing.xs }}>
      {label ? (
        <Text variant="label" color="textMuted">
          {label}
        </Text>
      ) : null}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          backgroundColor: t.colors.surface,
          borderWidth: 1,
          borderColor: error ? t.colors.danger : t.colors.borderStrong,
          borderRadius: t.radius.md,
          paddingHorizontal: t.spacing.md,
          height: 52,
        }}>
        {prefix ? (
          <Text variant="bodyLg" color="textMuted" style={{ marginRight: t.spacing.sm }}>
            {prefix}
          </Text>
        ) : null}
        <TextInput
          {...input}
          placeholderTextColor={t.colors.textFaint}
          style={[t.type.bodyLg, { flex: 1, color: t.colors.text, padding: 0 }]}
        />
      </View>
      {error ? (
        <Text variant="caption" color="danger">
          {error}
        </Text>
      ) : null}
    </View>
  );
}
