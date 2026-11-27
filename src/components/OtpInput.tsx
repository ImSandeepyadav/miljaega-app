/**
 * OtpInput — fixed-length code entry (A1b). A single hidden TextInput drives N
 * visible cells; tapping anywhere focuses it. Calls onComplete when full.
 */
import React, { useRef, useState } from 'react';
import { View, TextInput, Pressable } from 'react-native';
import { useTheme } from '../theme';
import { Text } from './Text';

interface Props {
  length?: number;
  value: string;
  onChange: (v: string) => void;
  onComplete?: (v: string) => void;
  autoFocus?: boolean;
}

export function OtpInput({ length = 6, value, onChange, onComplete, autoFocus = true }: Props) {
  const t = useTheme();
  const ref = useRef<TextInput>(null);
  const [focused, setFocused] = useState(false);

  const handle = (raw: string) => {
    const digits = raw.replace(/[^0-9]/g, '').slice(0, length);
    onChange(digits);
    if (digits.length === length) onComplete?.(digits);
  };

  const cells = Array.from({ length });
  const activeIndex = Math.min(value.length, length - 1);

  return (
    <Pressable onPress={() => ref.current?.focus()}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: t.spacing.sm }}>
        {cells.map((_, i) => {
          const filled = i < value.length;
          const isActive = focused && i === activeIndex;
          return (
            <View
              key={i}
              style={{
                flex: 1,
                height: 56,
                borderRadius: t.radius.md,
                borderWidth: isActive ? 2 : 1,
                borderColor: isActive
                  ? t.colors.brand
                  : filled
                  ? t.colors.borderStrong
                  : t.colors.border,
                backgroundColor: t.colors.surface,
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <Text variant="h2">{value[i] ?? ''}</Text>
            </View>
          );
        })}
      </View>
      <TextInput
        ref={ref}
        value={value}
        onChangeText={handle}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        keyboardType="number-pad"
        maxLength={length}
        autoFocus={autoFocus}
        textContentType="oneTimeCode"
        autoComplete="sms-otp"
        style={{ position: 'absolute', opacity: 0, height: 1, width: 1 }}
      />
    </Pressable>
  );
}
