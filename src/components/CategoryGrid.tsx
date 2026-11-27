/**
 * CategoryGrid — tappable category tiles (A2). Glyphs are a local id→emoji map
 * (swap for the icon set later); unknown ids fall back to a wrench.
 */
import React from 'react';
import { View, Pressable } from 'react-native';
import { useTheme } from '../theme';
import { Text } from './Text';
import type { CategoryDoc } from '../api/types';

const GLYPH: Record<string, string> = {
  engine: '⚙️',
  brakes: '🛑',
  electrical: '🔌',
  body: '🏍️',
  tyres: '🛞',
  chain: '⛓️',
};

export function CategoryGrid({
  categories,
  onSelect,
}: {
  categories: CategoryDoc[];
  onSelect: (c: CategoryDoc) => void;
}) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: t.spacing.sm }}>
      {categories.map(c => (
        <Pressable
          key={c.id}
          onPress={() => onSelect(c)}
          style={({ pressed }) => ({
            width: '31%',
            aspectRatio: 1,
            backgroundColor: pressed ? t.colors.brandSoft : t.colors.surface,
            borderWidth: 1,
            borderColor: t.colors.border,
            borderRadius: t.radius.lg,
            alignItems: 'center',
            justifyContent: 'center',
            gap: t.spacing.xs,
            padding: t.spacing.sm,
          })}>
          <Text style={{ fontSize: 26 }}>{GLYPH[c.id] ?? '🔧'}</Text>
          <Text variant="caption" align="center" numberOfLines={2}>
            {c.name}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}
