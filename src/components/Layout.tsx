/**
 * Small layout primitives: Divider, Row, SectionHeader, KeyValue.
 */
import React from 'react';
import { View, StyleSheet, type ViewStyle } from 'react-native';
import { useTheme } from '../theme';
import { Text } from './Text';

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  spread: { justifyContent: 'space-between' },
});

export function Divider() {
  const t = useTheme();
  return <View style={{ height: 1, backgroundColor: t.colors.border }} />;
}

export function Row({
  children,
  gap,
  spread,
  style,
}: {
  children: React.ReactNode;
  gap?: number;
  spread?: boolean;
  style?: ViewStyle;
}) {
  return <View style={[s.row, spread && s.spread, gap != null && { gap }, style]}>{children}</View>;
}

export function SectionHeader({ title, action }: { title: string; action?: React.ReactNode }) {
  return (
    <Row spread>
      <Text variant="h3">{title}</Text>
      {action}
    </Row>
  );
}

export function KeyValue({ label, value }: { label: string; value: string }) {
  return (
    <Row spread>
      <Text variant="body" color="textMuted">
        {label}
      </Text>
      <Text variant="bodyMedium">{value}</Text>
    </Row>
  );
}
