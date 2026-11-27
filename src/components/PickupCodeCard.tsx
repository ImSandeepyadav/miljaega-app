/**
 * PickupCodeCard — the 4-digit code the customer shows the shop at pickup (A9).
 * The shop enters it in verifyPickup (B7) to release collection.
 */
import React from 'react';
import { View } from 'react-native';
import { useTheme } from '../theme';
import { Card } from './Card';
import { Text } from './Text';

export function PickupCodeCard({ code }: { code: string }) {
  const t = useTheme();
  const digits = code.padStart(4, '0').slice(0, 4).split('');
  return (
    <Card style={{ alignItems: 'center', backgroundColor: t.colors.brandSofter }}>
      <Text variant="label" color="textMuted">
        SHOW THIS CODE AT PICKUP
      </Text>
      <View style={{ flexDirection: 'row', gap: t.spacing.sm, marginTop: t.spacing.md }}>
        {digits.map((d, i) => (
          <View
            key={i}
            style={{
              width: 52,
              height: 64,
              borderRadius: t.radius.md,
              backgroundColor: t.colors.surface,
              borderWidth: 1,
              borderColor: t.colors.borderStrong,
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            <Text variant="display" color="brandDark">
              {d}
            </Text>
          </View>
        ))}
      </View>
      <Text variant="caption" color="textFaint" align="center" style={{ marginTop: t.spacing.md }}>
        The shop enters this to confirm you collected the part.
      </Text>
    </Card>
  );
}
