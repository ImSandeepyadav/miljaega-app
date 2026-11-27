/**
 * A9 — Pickup code. The 4-digit code the customer shows the shop; the shop
 * enters it (verifyPickup, B7) to confirm collection.
 */
import React, { useEffect, useState } from 'react';
import { View, ScrollView, Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import { Text, Icon, Loading } from '../../components';
import { useTheme } from '../../theme';
import { api } from '../../api';
import { formatMoney } from '../../utils/format';
import type { OrderDoc } from '../../api/types';
import type { CustomerStackParamList } from '../../navigation/types';

// Decorative QR pattern (matches the design's 7×7 grid). true = filled cell.
const QR_PATTERN: boolean[][] = [
  [true, false, true, true, false, true, true],
  [false, true, false, true, true, false, false],
  [true, false, true, false, false, true, true],
  [true, true, false, true, true, false, true],
  [false, false, true, false, true, true, false],
  [true, true, false, true, false, false, true],
  [true, false, true, true, false, true, false],
];

export function PickupCodeScreen({ route }: { route: RouteProp<CustomerStackParamList, 'PickupCode'> }) {
  const t = useTheme();
  const nav = useNavigation();
  const insets = useSafeAreaInsets();
  const [order, setOrder] = useState<OrderDoc | null>(null);
  useEffect(() => api.streamOrder(route.params.orderId, setOrder), [route.params.orderId]);

  if (!order) {
    return (
      <View style={{ flex: 1, backgroundColor: t.colors.bg }}>
        <Loading />
      </View>
    );
  }

  const digits = String(order.pickupCode).split('');

  return (
    <View style={{ flex: 1, backgroundColor: t.colors.bg }}>
      {/* Header */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 13,
          paddingTop: insets.top + 16,
          paddingHorizontal: 16,
          paddingBottom: 14,
          backgroundColor: t.colors.surface,
          borderBottomWidth: 1,
          borderBottomColor: t.colors.border,
        }}>
        <Pressable onPress={() => nav.goBack()} hitSlop={8}>
          <Icon name="chevron-left" size={22} color={t.colors.text} strokeWidth={2.2} />
        </Pressable>
        <Text style={{ fontSize: 16.5, fontFamily: t.fonts.display, color: t.colors.text }}>
          Collect your order
        </Text>
      </View>

      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingVertical: 20,
          paddingBottom: 20 + insets.bottom,
          alignItems: 'center',
        }}>
        {/* Intro line */}
        <Text
          style={{ fontSize: 14, color: t.colors.textMuted, textAlign: 'center', maxWidth: 280, lineHeight: 20 }}>
          Show this code at{' '}
          <Text style={{ color: t.colors.text, fontFamily: t.fonts.bodySemiBold }}>{order.shopName}</Text> to
          collect. The shop enters it to release your order.
        </Text>

        {/* Code + QR card */}
        <View
          style={{
            width: '100%',
            backgroundColor: t.colors.surface,
            borderWidth: 1,
            borderColor: t.colors.border,
            borderRadius: 20,
            padding: 24,
            marginTop: 18,
            alignItems: 'center',
            shadowColor: '#0F5A50',
            shadowOpacity: 0.08,
            shadowRadius: 30,
            shadowOffset: { width: 0, height: 12 },
            elevation: 3,
          }}>
          <Text
            style={{
              fontSize: 11,
              fontFamily: t.fonts.bodyBold,
              letterSpacing: 1.7,
              color: t.colors.textFaint,
            }}>
            PICKUP CODE
          </Text>

          {/* Digit boxes */}
          <View style={{ flexDirection: 'row', gap: 12, marginTop: 14 }}>
            {digits.map((d, i) => (
              <View
                key={i}
                style={{
                  width: 52,
                  height: 64,
                  borderRadius: 13,
                  backgroundColor: t.colors.brandSoft,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                <Text style={{ fontFamily: t.fonts.displayBold, fontSize: 34, color: t.colors.brand }}>
                  {d}
                </Text>
              </View>
            ))}
          </View>

          {/* Decorative QR */}
          <View
            style={{
              width: 150,
              height: 150,
              marginTop: 22,
              borderRadius: 14,
              backgroundColor: t.colors.text,
              padding: 14,
              gap: 3,
            }}>
            {QR_PATTERN.map((row, r) => (
              <View key={r} style={{ flexDirection: 'row', flex: 1, gap: 3 }}>
                {row.map((on, c) => (
                  <View
                    key={c}
                    style={{
                      flex: 1,
                      borderRadius: 2,
                      backgroundColor: on ? t.colors.surface : 'transparent',
                    }}
                  />
                ))}
              </View>
            ))}
          </View>

          <Text style={{ fontSize: 12, color: t.colors.textFaint, marginTop: 16 }}>
            Or let the shop scan this QR
          </Text>
        </View>

        {/* Escrow note */}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 9,
            marginTop: 16,
            width: '100%',
            backgroundColor: t.colors.brandSoft,
            borderWidth: 1,
            borderColor: '#CDE7E0',
            borderRadius: 12,
            paddingVertical: 11,
            paddingHorizontal: 14,
          }}>
          <Icon name="lock" size={17} color={t.colors.brandDark} strokeWidth={2} />
          <Text style={{ flex: 1, fontSize: 12.5, color: t.colors.brandDark, lineHeight: 17 }}>
            {formatMoney(order.amount)} releases to {order.shopName} only once this code is verified.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}
