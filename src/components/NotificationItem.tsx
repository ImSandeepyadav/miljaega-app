/**
 * NotificationItem — one row in the notifications list (A14). Unread rows carry
 * a brand dot. An emoji per type keeps it scannable until the icon set lands.
 */
import React from 'react';
import { View, Pressable } from 'react-native';
import { useTheme } from '../theme';
import { Text } from './Text';
import { timeAgo } from '../utils/format';
import type { NotificationDoc } from '../api/types';

const GLYPH: Record<string, string> = {
  reply: '💬',
  request_created: '🔧',
  payment_held: '🔒',
  ready: '✅',
  sourcing: '📦',
  arrived: '📦',
  completed: '🎉',
  refund: '↩️',
};

export function NotificationItem({
  item,
  onPress,
}: {
  item: NotificationDoc;
  onPress?: () => void;
}) {
  const t = useTheme();
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: 'row',
        gap: t.spacing.md,
        paddingVertical: t.spacing.md,
        opacity: pressed ? 0.9 : 1,
      })}>
      <Text style={{ fontSize: 22 }}>{GLYPH[item.type] ?? '🔔'}</Text>
      <View style={{ flex: 1, gap: 2 }}>
        <Text variant="bodyMedium" color={item.read ? 'textMuted' : 'text'}>
          {item.title}
        </Text>
        <Text variant="body" color="textMuted">
          {item.body}
        </Text>
        <Text variant="caption" color="textFaint">
          {timeAgo(item.createdAt)}
        </Text>
      </View>
      {!item.read ? (
        <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: t.colors.brand, marginTop: 6 }} />
      ) : null}
    </Pressable>
  );
}
