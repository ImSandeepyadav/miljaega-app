/**
 * Step-0/skeleton placeholder, now built on the design system. Each A#/B# screen
 * renders this until its Part ships the real UI.
 */
import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Screen } from './Screen';
import { Text } from './Text';
import { Button } from './Button';
import { Chip } from './Chip';

export interface PlaceholderAction {
  label: string;
  onPress: () => void;
}

interface Props {
  code: string;
  title: string;
  subtitle?: string;
  actions?: PlaceholderAction[];
}

const styles = StyleSheet.create({ spacer: { flex: 1 } });

export function PlaceholderScreen({ code, title, subtitle, actions }: Props) {
  return (
    <Screen scroll>
      <Chip label={code} />
      <Text variant="h1">{title}</Text>
      {subtitle ? (
        <Text variant="body" color="textMuted">
          {subtitle}
        </Text>
      ) : null}

      <View style={styles.spacer} />

      {actions?.map((a, i) => (
        <Button
          key={a.label}
          label={a.label}
          onPress={a.onPress}
          variant={i === 0 ? 'primary' : 'secondary'}
        />
      ))}
    </Screen>
  );
}
