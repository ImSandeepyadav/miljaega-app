/**
 * TrustBadge — shop trust markers (contract Badge). Renders a single badge or a
 * row of them. Glyphs are emoji (swap for the icon set when it lands).
 */
import React from 'react';
import { View } from 'react-native';
import { useTheme } from '../theme';
import { Text } from './Text';
import type { Badge } from '../api/types';

const META: Record<Badge, { glyph: string; label: string }> = {
  verified: { glyph: '✓', label: 'Verified' },
  top_rated: { glyph: '★', label: 'Top rated' },
  genuine_parts: { glyph: '🛡️', label: 'Genuine parts' },
};

export function TrustBadge({ badge }: { badge: Badge }) {
  const t = useTheme();
  const m = META[badge];
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        backgroundColor: t.colors.brandSoft,
        paddingHorizontal: t.spacing.sm,
        paddingVertical: 3,
        borderRadius: t.radius.sm,
      }}>
      <Text variant="caption" color="brandDark">
        {m.glyph}
      </Text>
      <Text variant="caption" color="brandDark">
        {m.label}
      </Text>
    </View>
  );
}

export function TrustBadgeRow({ badges }: { badges: Badge[] }) {
  const t = useTheme();
  if (!badges.length) return null;
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: t.spacing.xs }}>
      {badges.map(b => (
        <TrustBadge key={b} badge={b} />
      ))}
    </View>
  );
}
