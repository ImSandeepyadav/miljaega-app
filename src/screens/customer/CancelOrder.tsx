/**
 * A20 — Cancel order (before pickup/delivery). Reason picker + refund preview
 * ("Full ₹X back — money never left escrow") + confirm.
 */
import React, { useEffect, useState } from 'react';
import { View, ScrollView, Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import { Text, Icon, ScreenHeader, Loading } from '../../components';
import { useTheme } from '../../theme';
import { api } from '../../api';
import { formatMoney } from '../../utils/format';
import type { OrderDoc } from '../../api/types';
import type { CustomerStackParamList } from '../../navigation/types';

const REASONS = ['Taking too long', 'Changed my mind', 'Found elsewhere', 'Other'];

export function CancelOrderScreen({ route }: { route: RouteProp<CustomerStackParamList, 'CancelOrder'> }) {
  const t = useTheme();
  const nav = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const { orderId } = route.params;
  const [order, setOrder] = useState<OrderDoc | null>(null);
  const [reason, setReason] = useState(REASONS[0]);
  const [busy, setBusy] = useState(false);

  useEffect(() => api.streamOrder(orderId, setOrder), [orderId]);

  if (!order) {
    return (
      <View style={{ flex: 1, backgroundColor: t.colors.bg }}>
        <ScreenHeader title="Cancel order" onBack={() => nav.goBack()} />
        <Loading />
      </View>
    );
  }

  const confirm = async () => {
    if (busy) return;
    setBusy(true);
    await api.cancelOrder(orderId, reason);
    nav.replace('RefundStatus', { orderId });
  };

  return (
    <View style={{ flex: 1, backgroundColor: t.colors.bg }}>
      <ScreenHeader title="Cancel order" onBack={() => nav.goBack()} />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 24 }}>
        {/* order summary */}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 12,
            backgroundColor: t.colors.surface,
            borderWidth: 1,
            borderColor: t.colors.border,
            borderRadius: 16,
            padding: 14,
          }}>
          <View style={{ width: 52, height: 52, borderRadius: 12, backgroundColor: t.colors.brandSoft }} />
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 14.5, fontFamily: t.fonts.bodyBold, color: t.colors.text }}>{order.item}</Text>
            <Text style={{ fontSize: 12.5, color: t.colors.textMuted, marginTop: 1 }}>
              {order.shopName} · {formatMoney(order.amount)}
            </Text>
          </View>
        </View>

        {/* reason */}
        <View>
          <Text style={{ fontSize: 11, fontFamily: t.fonts.bodyBold, letterSpacing: 0.8, color: '#7A8B86', marginBottom: 8, textTransform: 'uppercase' }}>Reason</Text>
          <View style={{ gap: 9 }}>
            {REASONS.map(r => {
              const on = r === reason;
              return (
                <Pressable
                  key={r}
                  onPress={() => setReason(r)}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    backgroundColor: t.colors.surface,
                    borderWidth: on ? 1.5 : 1,
                    borderColor: on ? t.colors.brand : t.colors.border,
                    borderRadius: 13,
                    paddingVertical: 13,
                    paddingHorizontal: 14,
                  }}>
                  <Text style={{ fontSize: 14, fontFamily: on ? t.fonts.bodySemiBold : t.fonts.bodyMedium, color: on ? t.colors.text : t.colors.textMuted }}>{r}</Text>
                  {on ? (
                    <View style={{ width: 19, height: 19, borderRadius: 10, backgroundColor: t.colors.brand, alignItems: 'center', justifyContent: 'center' }}>
                      <Icon name="check" size={11} color={t.colors.onBrand} strokeWidth={3.4} />
                    </View>
                  ) : (
                    <View style={{ width: 19, height: 19, borderRadius: 10, borderWidth: 2, borderColor: '#D7E0DD' }} />
                  )}
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* refund preview */}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 11,
            backgroundColor: t.colors.brandSoft,
            borderWidth: 1,
            borderColor: '#CDE7E0',
            borderRadius: 14,
            padding: 14,
          }}>
          <Icon name="check-circle" size={20} color={t.colors.brandDark} strokeWidth={2} />
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 14, fontFamily: t.fonts.bodyBold, color: t.colors.brandDark }}>Full {formatMoney(order.amount)} back</Text>
            <Text style={{ fontSize: 12, color: '#3A756A', marginTop: 1 }}>Your money never left escrow — refunded instantly.</Text>
          </View>
        </View>
      </ScrollView>

      <View style={{ paddingTop: 12, paddingHorizontal: 16, paddingBottom: insets.bottom + 14, backgroundColor: t.colors.surface, borderTopWidth: 1, borderTopColor: t.colors.border, gap: 10 }}>
        <Pressable
          onPress={confirm}
          disabled={busy}
          style={{ backgroundColor: t.colors.danger, borderRadius: 15, paddingVertical: 16, alignItems: 'center', opacity: busy ? 0.6 : 1 }}>
          <Text style={{ fontSize: 16, fontFamily: t.fonts.display, color: t.colors.onBrand }}>Cancel & refund {formatMoney(order.amount)}</Text>
        </Pressable>
        <Pressable onPress={() => nav.goBack()} style={{ alignItems: 'center', paddingVertical: 4 }}>
          <Text style={{ fontSize: 13.5, fontFamily: t.fonts.bodyBold, color: t.colors.textMuted }}>Keep my order</Text>
        </Pressable>
      </View>
    </View>
  );
}
