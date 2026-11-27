/**
 * TrustSeal — the "100% safe · full refund guarantee" reassurance block shown on
 * onboarding (A0) and payment (A7). `compact` renders a one-line strip.
 */
import React from 'react';
import { View } from 'react-native';
import { useTheme } from '../theme';
import { Text } from './Text';

export function TrustSeal({ compact = false }: { compact?: boolean }) {
  const t = useTheme();
  if (compact) {
    return (
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: t.spacing.sm,
          backgroundColor: t.colors.successSoft,
          borderRadius: t.radius.md,
          padding: t.spacing.md,
        }}>
        <Text style={{ fontSize: 16 }}>🛡️</Text>
        <Text variant="label" color="success" style={{ flex: 1 }}>
          Money held safely · 100% refund guarantee
        </Text>
      </View>
    );
  }
  return (
    <View
      style={{
        alignItems: 'center',
        gap: t.spacing.xs,
        backgroundColor: t.colors.successSoft,
        borderRadius: t.radius.lg,
        padding: t.spacing.lg,
      }}>
      <Text style={{ fontSize: 28 }}>🛡️</Text>
      <Text variant="h3" color="success" align="center">
        100% safe — your money is protected
      </Text>
      <Text variant="body" color="textMuted" align="center">
        We hold your payment safely and release it to the shop only after you
        collect the part. Not collected? Full refund, guaranteed.
      </Text>
    </View>
  );
}
