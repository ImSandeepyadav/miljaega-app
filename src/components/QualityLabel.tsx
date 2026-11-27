/**
 * QualityLabel — colored pill for a part's quality (contract QualityLabel).
 *   genuine → success · oem → info · aftermarket → warning · local → muted
 */
import React from 'react';
import { View } from 'react-native';
import { useTheme, type AppColors } from '../theme';
import { Text } from './Text';
import type { QualityLabel as QLabel } from '../api/types';

const NAME: Record<QLabel, string> = {
  genuine: 'Genuine',
  oem: 'OEM',
  aftermarket: 'Aftermarket',
  local: 'Local',
};

const TONE: Record<QLabel, { fg: keyof AppColors; bg: keyof AppColors }> = {
  genuine: { fg: 'success', bg: 'successSoft' },
  oem: { fg: 'info', bg: 'infoSoft' },
  aftermarket: { fg: 'warning', bg: 'warningSoft' },
  local: { fg: 'textMuted', bg: 'surfaceAlt' },
};

export function QualityLabel({ label }: { label: QLabel }) {
  const t = useTheme();
  const tone = TONE[label];
  return (
    <View
      style={{
        alignSelf: 'flex-start',
        backgroundColor: t.colors[tone.bg],
        paddingHorizontal: t.spacing.sm,
        paddingVertical: 2,
        borderRadius: t.radius.sm,
      }}>
      <Text variant="caption" color={tone.fg}>
        {NAME[label]}
      </Text>
    </View>
  );
}
