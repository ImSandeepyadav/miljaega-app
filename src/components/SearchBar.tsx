/**
 * SearchBar — the A2 part-search entry. Read-only "tap to search" or an actual
 * input depending on `onPress` vs `onChangeText`.
 */
import React from 'react';
import { View, TextInput, Pressable } from 'react-native';
import { useTheme } from '../theme';
import { Text } from './Text';

interface Props {
  value?: string;
  placeholder?: string;
  onChangeText?: (v: string) => void;
  onPress?: () => void;
  onSubmit?: () => void;
  autoFocus?: boolean;
}

export function SearchBar({
  value,
  placeholder = 'Search a part — e.g. brake pad',
  onChangeText,
  onPress,
  onSubmit,
  autoFocus,
}: Props) {
  const t = useTheme();
  const body = (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: t.spacing.sm,
        backgroundColor: t.colors.surface,
        borderWidth: 1,
        borderColor: t.colors.borderStrong,
        borderRadius: t.radius.pill,
        paddingHorizontal: t.spacing.lg,
        height: 50,
      }}>
      <Text style={{ fontSize: 16 }}>🔍</Text>
      {onPress ? (
        <Text variant="bodyLg" color="textFaint">
          {placeholder}
        </Text>
      ) : (
        <TextInput
          value={value}
          onChangeText={onChangeText}
          onSubmitEditing={onSubmit}
          placeholder={placeholder}
          placeholderTextColor={t.colors.textFaint}
          returnKeyType="search"
          autoFocus={autoFocus}
          style={[t.type.bodyLg, { flex: 1, color: t.colors.text, padding: 0 }]}
        />
      )}
    </View>
  );
  return onPress ? <Pressable onPress={onPress}>{body}</Pressable> : body;
}
