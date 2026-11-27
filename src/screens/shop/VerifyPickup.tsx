/**
 * B7 — Verify pickup. Shop enters the customer's 4-digit code; verifyPickup
 * marks the order COLLECTED (payout releases after the customer confirms).
 */
import React, { useRef, useState } from 'react';
import { View, Pressable, TextInput } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, type NavigationProp, type RouteProp } from '@react-navigation/native';
import { Text, Icon } from '../../components';
import { useTheme } from '../../theme';
import { api } from '../../api';
import type { ShopStackParamList } from '../../navigation/types';

type Nav = NavigationProp<ShopStackParamList>;

export function VerifyPickupScreen({ route }: { route: RouteProp<ShopStackParamList, 'VerifyPickup'> }) {
  const t = useTheme();
  const nav = useNavigation<Nav>();
  const insets = useSafeAreaInsets();
  const { orderId } = route.params;
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [ok, setOk] = useState(false);
  const inputRef = useRef<TextInput>(null);

  const verify = async (value: string) => {
    setBusy(true);
    setError(undefined);
    try {
      const res = await api.verifyPickup(orderId, value);
      if (res.ok) setOk(true);
      else {
        setError('Incorrect code. Ask the customer to re-check.');
        setCode('');
      }
    } catch {
      setError('Could not verify. Try again.');
    } finally {
      setBusy(false);
    }
  };

  const onChangeCode = (raw: string) => {
    const digits = raw.replace(/[^0-9]/g, '').slice(0, 4);
    setError(undefined);
    setCode(digits);
    if (digits.length === 4) verify(digits);
  };

  // Teal header shared by both states.
  const Header = (
    <View
      style={{
        backgroundColor: t.colors.brandDark,
        paddingTop: insets.top + 15,
        paddingBottom: 15,
        paddingHorizontal: 16,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 13,
      }}>
      <Pressable onPress={() => nav.goBack()} hitSlop={8}>
        <Icon name="chevron-left" size={22} color={t.colors.onBrand} strokeWidth={2.2} />
      </Pressable>
      <Text style={{ fontFamily: t.fonts.display, fontSize: 16, color: t.colors.onBrand }}>Verify pickup</Text>
    </View>
  );

  if (ok) {
    return (
      <View style={{ flex: 1, backgroundColor: t.colors.bg }}>
        {Header}
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24, gap: 14 }}>
          <View
            style={{
              width: 72,
              height: 72,
              borderRadius: 36,
              backgroundColor: t.colors.successSoft,
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            <Icon name="check-circle" size={40} color={t.colors.success} strokeWidth={2.2} />
          </View>
          <Text style={{ fontFamily: t.fonts.displayBold, fontSize: 24, color: t.colors.text, textAlign: 'center' }}>
            Pickup verified
          </Text>
          <Text style={{ fontSize: 14, color: t.colors.textMuted, textAlign: 'center', lineHeight: 20, maxWidth: 280 }}>
            Payout releases once the customer confirms receipt.
          </Text>
        </View>
        <View style={{ padding: 16, paddingBottom: insets.bottom + 14, backgroundColor: t.colors.surface, borderTopWidth: 1, borderTopColor: t.colors.border }}>
          <Pressable
            onPress={() => nav.navigate('Tabs', { screen: 'Active' })}
            style={{
              backgroundColor: t.colors.brandDark,
              borderRadius: 15,
              paddingVertical: 16,
              alignItems: 'center',
            }}>
            <Text style={{ fontFamily: t.fonts.display, fontSize: 16.5, color: t.colors.onBrand }}>Done</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: t.colors.bg }}>
      {Header}

      <Pressable
        onPress={() => inputRef.current?.focus()}
        style={{ flex: 1, paddingHorizontal: 16, paddingTop: 22, alignItems: 'center' }}>
        <Text style={{ fontSize: 14, color: t.colors.textMuted, textAlign: 'center', lineHeight: 20, maxWidth: 280 }}>
          Ask the customer for their{' '}
          <Text style={{ fontFamily: t.fonts.bodySemiBold, color: t.colors.text }}>4-digit pickup code</Text> and enter
          it to hand over the order.
        </Text>

        {/* Code cells */}
        <View style={{ flexDirection: 'row', gap: 12, marginTop: 22 }}>
          {Array.from({ length: 4 }).map((_, i) => {
            const filled = i < code.length;
            return (
              <View
                key={i}
                style={{
                  width: 56,
                  height: 66,
                  borderRadius: 14,
                  borderWidth: 1.5,
                  borderColor: filled ? t.colors.brandDark : t.colors.border,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                {filled ? (
                  <Text style={{ fontFamily: t.fonts.displayBold, fontSize: 30, color: t.colors.text }}>{code[i]}</Text>
                ) : (
                  <Text style={{ fontSize: 28, color: t.colors.borderStrong }}>•</Text>
                )}
              </View>
            );
          })}
        </View>

        {error ? (
          <Text style={{ fontSize: 13, color: t.colors.danger, textAlign: 'center', marginTop: 14, maxWidth: 280 }}>
            {error}
          </Text>
        ) : null}

        {/* or divider */}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 22 }}>
          <View style={{ width: 38, height: 1, backgroundColor: t.colors.borderStrong }} />
          <Text style={{ fontSize: 12, fontFamily: t.fonts.bodySemiBold, color: t.colors.textFaint }}>or</Text>
          <View style={{ width: 38, height: 1, backgroundColor: t.colors.borderStrong }} />
        </View>

        {/* Scan QR pill */}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 9,
            marginTop: 16,
            backgroundColor: t.colors.surface,
            borderWidth: 1,
            borderColor: t.colors.border,
            borderRadius: 13,
            paddingHorizontal: 18,
            paddingVertical: 13,
          }}>
          <Icon name="grid" size={19} color={t.colors.brandDark} strokeWidth={2} />
          <Text style={{ fontSize: 14, fontFamily: t.fonts.bodyBold, color: t.colors.brandDark }}>
            Scan customer's QR
          </Text>
        </View>

        {/* Hidden input driving the cells */}
        <TextInput
          ref={inputRef}
          value={code}
          onChangeText={onChangeCode}
          keyboardType="number-pad"
          maxLength={4}
          autoFocus
          textContentType="oneTimeCode"
          autoComplete="sms-otp"
          style={{ position: 'absolute', opacity: 0, height: 1, width: 1 }}
        />
      </Pressable>

      {/* Bottom action bar */}
      <View
        style={{
          paddingHorizontal: 16,
          paddingTop: 12,
          paddingBottom: insets.bottom + 14,
          backgroundColor: t.colors.surface,
          borderTopWidth: 1,
          borderTopColor: t.colors.border,
        }}>
        <Pressable
          onPress={() => verify(code)}
          disabled={code.length !== 4 || busy}
          style={{
            backgroundColor: t.colors.brandDark,
            borderRadius: 15,
            paddingVertical: 16,
            alignItems: 'center',
            opacity: code.length !== 4 || busy ? 0.5 : 1,
            shadowColor: t.colors.brandDark,
            shadowOpacity: 0.3,
            shadowRadius: 24,
            shadowOffset: { width: 0, height: 10 },
            elevation: 4,
          }}>
          <Text style={{ fontFamily: t.fonts.display, fontSize: 16.5, color: t.colors.onBrand }}>
            {busy ? 'Verifying…' : 'Verify & hand over'}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}
