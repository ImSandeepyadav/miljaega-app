/**
 * Rating — compact star rating. `interactive` makes it a tappable input (A10).
 */
import React from 'react';
import { View, Pressable } from 'react-native';
import { useTheme } from '../theme';
import { Text } from './Text';

interface Props {
  value: number; // 0..5
  count?: number; // ratingCount, shown as "(214)"
  size?: number;
  interactive?: boolean;
  onChange?: (v: number) => void;
}

export function Rating({ value, count, size = 14, interactive = false, onChange }: Props) {
  const t = useTheme();
  const stars = [1, 2, 3, 4, 5];
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
      {stars.map(i => {
        const filled = interactive ? i <= value : i <= Math.round(value);
        const star = (
          <Text weightColor={filled ? t.colors.warning : t.colors.borderStrong} style={{ fontSize: size }}>
            ★
          </Text>
        );
        return interactive ? (
          <Pressable key={i} onPress={() => onChange?.(i)} hitSlop={6}>
            {star}
          </Pressable>
        ) : (
          <React.Fragment key={i}>{star}</React.Fragment>
        );
      })}
      {!interactive ? (
        <Text variant="caption" color="textMuted" style={{ marginLeft: 4 }}>
          {value.toFixed(1)}
          {count != null ? ` (${count})` : ''}
        </Text>
      ) : null}
    </View>
  );
}
