/**
 * A11 — My orders. ⚡streamMyOrders with an Active / Past filter.
 */
import React, { useEffect, useMemo, useState } from 'react';
import { View, ScrollView, Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, type NavigationProp } from '@react-navigation/native';
import { Text, EmptyState, Loading } from '../../components';
import { useTheme } from '../../theme';
import { useSession } from '../../store/session';
import { api } from '../../api';
import { formatMoney } from '../../utils/format';
import type { OrderDoc, OrderStatus } from '../../api/types';
import type { CustomerStackParamList } from '../../navigation/types';

type Nav = NavigationProp<CustomerStackParamList>;
const PAST = new Set<OrderStatus>(['COMPLETED', 'CANCELLED', 'REFUNDED']);

type Tone = 'amber' | 'green' | 'grey' | 'red';
const STATUS_META: Record<OrderStatus, { label: string; tone: Tone }> = {
  AWAITING_PAYMENT: { label: 'Awaiting pay', tone: 'amber' },
  PAID_HELD: { label: 'Paid · held', tone: 'green' },
  SOURCING: { label: 'Sourcing', tone: 'amber' },
  ARRIVED: { label: 'Arrived', tone: 'amber' },
  READY: { label: 'Ready · pickup', tone: 'green' },
  COLLECTED: { label: 'Collected', tone: 'grey' },
  COMPLETED: { label: 'Collected', tone: 'grey' },
  PAYMENT_FAILED: { label: 'Payment failed', tone: 'red' },
  CANCELLED: { label: 'Cancelled', tone: 'red' },
  DISPUTED: { label: 'Disputed', tone: 'red' },
  REFUNDED: { label: 'Refunded', tone: 'red' },
};

export function OrdersScreen() {
  const t = useTheme();
  const nav = useNavigation<Nav>();
  const insets = useSafeAreaInsets();
  const uid = useSession(s => s.uid);
  const [orders, setOrders] = useState<OrderDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'active' | 'past'>('active');

  useEffect(() => {
    if (!uid) return;
    return api.streamMyOrders(uid, o => {
      setOrders(o);
      setLoading(false);
    });
  }, [uid]);

  const shown = useMemo(
    () => orders.filter(o => (tab === 'past' ? PAST.has(o.status) : !PAST.has(o.status))),
    [orders, tab],
  );

  const TONES: Record<Tone, { pillFg: string; pillBg: string; avBg: string; avFg: string }> = {
    amber: { pillFg: '#B0771A', pillBg: '#FBEFD8', avBg: '#F6E6C4', avFg: '#B0771A' },
    green: { pillFg: t.colors.success, pillBg: t.colors.successSoft, avBg: t.colors.brandSoft, avFg: t.colors.brand },
    grey: { pillFg: '#6D7A76', pillBg: '#EEF2F1', avBg: '#EEF2F1', avFg: '#7C8B86' },
    red: { pillFg: t.colors.danger, pillBg: t.colors.dangerSoft, avBg: t.colors.dangerSoft, avFg: t.colors.danger },
  };

  return (
    <View style={{ flex: 1, backgroundColor: t.colors.bg }}>
      {/* Header: title + Active / Past tabs */}
      <View
        style={{
          paddingTop: insets.top + 10,
          paddingHorizontal: 16,
          backgroundColor: t.colors.surface,
          borderBottomWidth: 1,
          borderBottomColor: t.colors.border,
        }}>
        <Text style={{ fontFamily: t.fonts.display, fontSize: 18, color: t.colors.text, paddingBottom: 12 }}>
          Requests & orders
        </Text>
        <View style={{ flexDirection: 'row', gap: 22 }}>
          {(['active', 'past'] as const).map(key => {
            const selected = tab === key;
            return (
              <Pressable
                key={key}
                onPress={() => setTab(key)}
                style={{
                  paddingBottom: 12,
                  borderBottomWidth: 2.5,
                  borderBottomColor: selected ? t.colors.brand : 'transparent',
                }}>
                <Text
                  style={{
                    fontSize: 14,
                    fontFamily: selected ? t.fonts.bodyBold : t.fonts.bodySemiBold,
                    color: selected ? t.colors.brand : t.colors.textFaint,
                  }}>
                  {key === 'active' ? 'Active' : 'Past'}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {loading ? (
        <Loading />
      ) : shown.length === 0 ? (
        <EmptyState
          glyph="📦"
          title={tab === 'active' ? 'No active orders' : 'No past orders'}
          message={
            tab === 'active'
              ? 'Your paid orders will show here.'
              : 'Completed and refunded orders appear here.'
          }
        />
      ) : (
        <ScrollView contentContainerStyle={{ padding: 16, gap: 11, paddingBottom: 24 }}>
          {tab === 'past' && (
            <Text
              style={{
                fontSize: 11,
                letterSpacing: 0.9,
                fontFamily: t.fonts.bodyBold,
                color: '#7A8B86',
                marginBottom: -3,
              }}>
              RECENTLY COMPLETED
            </Text>
          )}
          {shown.map(o => {
            const m = STATUS_META[o.status];
            const tone = TONES[m.tone];
            return (
              <Pressable
                key={o.id}
                onPress={() => nav.navigate('OrderDetail', { orderId: o.id })}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 12,
                  backgroundColor: t.colors.surface,
                  borderWidth: 1,
                  borderColor: t.colors.border,
                  borderRadius: 15,
                  padding: 14,
                  opacity: tab === 'past' ? 0.9 : 1,
                }}>
                <View
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 11,
                    backgroundColor: tone.avBg,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}>
                  <Text style={{ fontFamily: t.fonts.displayBold, fontSize: 16, color: tone.avFg }}>
                    {(o.shopName ?? '?').slice(0, 1).toUpperCase()}
                  </Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text
                    style={{ fontSize: 14.5, fontFamily: t.fonts.bodyBold, color: t.colors.text }}
                    numberOfLines={1}>
                    {o.item}
                  </Text>
                  <Text
                    style={{ fontSize: 12.5, color: t.colors.textMuted, marginTop: 2 }}
                    numberOfLines={1}>
                    {o.shopName} · {formatMoney(o.amount)}
                  </Text>
                </View>
                <View
                  style={{
                    backgroundColor: tone.pillBg,
                    borderRadius: 7,
                    paddingHorizontal: 9,
                    paddingVertical: 5,
                  }}>
                  <Text style={{ fontSize: 11, fontFamily: t.fonts.bodyBold, color: tone.pillFg }}>
                    {m.label}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </ScrollView>
      )}
    </View>
  );
}
