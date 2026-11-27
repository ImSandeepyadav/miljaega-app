/**
 * Loading / Empty / Error states — consistent placeholders for async screens.
 */
import React from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { useTheme } from '../theme';
import { Text } from './Text';
import { Button } from './Button';

const s = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});

export function Loading({ label }: { label?: string }) {
  const t = useTheme();
  return (
    <View style={[s.center, { gap: t.spacing.md, padding: t.spacing.xl }]}>
      <ActivityIndicator size="large" color={t.colors.brand} />
      {label ? (
        <Text variant="body" color="textMuted" align="center">
          {label}
        </Text>
      ) : null}
    </View>
  );
}

interface StateProps {
  glyph?: string;
  title: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({ glyph = '📭', title, message, actionLabel, onAction }: StateProps) {
  const t = useTheme();
  return (
    <View style={[s.center, { gap: t.spacing.sm, padding: t.spacing.xl }]}>
      <Text variant="display" align="center">
        {glyph}
      </Text>
      <Text variant="h2" align="center">
        {title}
      </Text>
      {message ? (
        <Text variant="body" color="textMuted" align="center">
          {message}
        </Text>
      ) : null}
      {actionLabel && onAction ? (
        <View style={{ marginTop: t.spacing.md, alignSelf: 'stretch' }}>
          <Button label={actionLabel} onPress={onAction} variant="secondary" />
        </View>
      ) : null}
    </View>
  );
}

export function ErrorState({
  glyph = '⚠️',
  title = 'Something went wrong',
  message,
  actionLabel = 'Try again',
  onAction,
}: Partial<StateProps>) {
  const t = useTheme();
  return (
    <View style={[s.center, { gap: t.spacing.sm, padding: t.spacing.xl }]}>
      <Text variant="display" align="center">
        {glyph}
      </Text>
      <Text variant="h2" align="center" color="danger">
        {title}
      </Text>
      {message ? (
        <Text variant="body" color="textMuted" align="center">
          {message}
        </Text>
      ) : null}
      {onAction ? (
        <View style={{ marginTop: t.spacing.md, alignSelf: 'stretch' }}>
          <Button label={actionLabel} onPress={onAction} variant="ghost" />
        </View>
      ) : null}
    </View>
  );
}
