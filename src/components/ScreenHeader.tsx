/**
 * ScreenHeader — the design's white top bar (back chevron + title, optional
 * subtitle + right slot). Token-only; matches A18–A24b / B10–B14 headers.
 */
import React from 'react';
import { View, Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme';
import { Text } from './Text';
import { Icon } from './Icon';

interface Props {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  right?: React.ReactNode;
  /** Shop screens use the dark-teal chrome. */
  dark?: boolean;
}

export function ScreenHeader({ title, subtitle, onBack, right, dark = false }: Props) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const bg = dark ? t.colors.brandDark : t.colors.surface;
  const fg = dark ? t.colors.onDark : t.colors.text;
  const sub = dark ? t.colors.brandSoft : t.colors.textFaint;

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 13,
        paddingHorizontal: 16,
        paddingTop: insets.top + 14,
        paddingBottom: 14,
        backgroundColor: bg,
        borderBottomWidth: dark ? 0 : 1,
        borderBottomColor: t.colors.border,
      }}>
      {onBack ? (
        <Pressable onPress={onBack} hitSlop={8}>
          <Icon name="chevron-left" size={22} color={fg} strokeWidth={2.2} />
        </Pressable>
      ) : null}
      <View style={{ flex: 1 }}>
        <Text style={{ fontFamily: t.fonts.display, fontSize: 16.5, color: fg }}>{title}</Text>
        {subtitle ? (
          <Text style={{ fontSize: 12, color: sub, marginTop: 2 }}>{subtitle}</Text>
        ) : null}
      </View>
      {right ?? null}
    </View>
  );
}
