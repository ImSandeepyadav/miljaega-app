/**
 * B5 — Active orders. Paid orders this shop is fulfilling (⚡streamShopOrders).
 */
import React, { useEffect, useMemo, useState } from 'react';
import { View, ScrollView, Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, type NavigationProp } from '@react-navigation/native';
import { Text, Loading, EmptyState } from '../../components';
import { useTheme, type Theme } from '../../theme';
import { useShop } from '../../store/shop';
import { api } from '../../api';
import { formatMoney, formatVehicle } from '../../utils/format';
import type { OrderDoc, OrderStatus } from '../../api/types';
import type { ShopStackParamList } from '../../navigation/types';

type Nav = NavigationProp<ShopStackParamList>;
const DONE = new Set(['COMPLETED', 'CANCELLED', 'REFUNDED']);

type Tone = 'brand' | 'amber' | 'success' | 'info' | 'danger';
type StatusUi = { label: string; tone: Tone; pct: number };

const STATUS_UI: Record<OrderStatus, StatusUi> = {
  AWAITING_PAYMENT: { label: 'Awaiting', tone: 'brand', pct: 10 },
  PAID_HELD: { label: 'Paid', tone: 'brand', pct: 20 },
  SOURCING: { label: 'Sourcing', tone: 'amber', pct: 35 },
  ARRIVED: { label: 'Arrived', tone: 'amber', pct: 55 },
  READY: { label: 'Ready', tone: 'success', pct: 75 },
  COLLECTED: { label: 'Handed over', tone: 'info', pct: 100 },
  COMPLETED: { label: 'Completed', tone: 'success', pct: 100 },
  PAYMENT_FAILED: { label: 'Failed', tone: 'danger', pct: 100 },
  CANCELLED: { label: 'Cancelled', tone: 'danger', pct: 100 },
  DISPUTED: { label: 'Disputed', tone: 'danger', pct: 100 },
  REFUNDED: { label: 'Refunded', tone: 'danger', pct: 100 },
};

// Tone → { text/glyph color, soft bg, progress-fill }. Amber uses the design's
// darker amber text (#B0771A) that has no theme token.
function toneColors(t: Theme, tone: Tone) {
  switch (tone) {
    case 'amber':
      return { fg: '#B0771A', bg: t.colors.warningSoft, fill: t.colors.warning };
    case 'success':
      return { fg: t.colors.success, bg: t.colors.successSoft, fill: t.colors.success };
    case 'info':
      return { fg: t.colors.info, bg: t.colors.infoSoft, fill: t.colors.info };
    case 'danger':
      return { fg: t.colors.danger, bg: t.colors.dangerSoft, fill: t.colors.danger };
    default:
      return { fg: t.colors.brand, bg: t.colors.brandSoft, fill: t.colors.brand };
  }
}

export function ActiveScreen() {
  const t = useTheme();
  const nav = useNavigation<Nav>();
  const insets = useSafeAreaInsets();
  const { shop } = useShop();
  const [orders, setOrders] = useState<OrderDoc[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!shop) return;
    return api.streamShopOrders(shop.id, o => {
      setOrders(o);
      setLoading(false);
    });
  }, [shop]);

  const active = useMemo(() => orders.filter(o => !DONE.has(o.status)), [orders]);

  return (
    <View style={{ flex: 1, backgroundColor: t.colors.bg }}>
      {/* Dark teal header */}
      <View
        style={{
          backgroundColor: t.colors.brandDark,
          paddingHorizontal: 16,
          paddingTop: insets.top + 14,
          paddingBottom: 16,
        }}>
        <Text style={{ fontFamily: t.fonts.display, fontSize: 18, color: t.colors.onBrand }}>
          Active orders
        </Text>
        <Text style={{ fontSize: 12.5, color: '#9FD3C8', marginTop: 2 }}>
          {active.length} {active.length === 1 ? 'order' : 'orders'} to fulfil
        </Text>
      </View>

      {loading ? (
        <Loading />
      ) : active.length === 0 ? (
        <EmptyState glyph="🛠️" title="No active orders" message="Paid orders you need to fulfil appear here." />
      ) : (
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 24, gap: 11 }}>
          {active.map(o => {
            const ui = STATUS_UI[o.status];
            const c = toneColors(t, ui.tone);
            return (
              <Pressable
                key={o.id}
                onPress={() => nav.navigate('OrderControl', { orderId: o.id })}
                style={{
                  backgroundColor: t.colors.surface,
                  borderWidth: 1,
                  borderColor: t.colors.border,
                  borderRadius: 15,
                  padding: 14,
                }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  {/* Colored initial avatar */}
                  <View
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: 11,
                      backgroundColor: c.bg,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}>
                    <Text style={{ fontFamily: t.fonts.displayBold, fontSize: 18, color: c.fg }}>
                      {(o.item || '?').slice(0, 1).toUpperCase()}
                    </Text>
                  </View>

                  <View style={{ flex: 1 }}>
                    <Text
                      style={{ fontSize: 14.5, fontFamily: t.fonts.bodyBold, color: t.colors.text }}
                      numberOfLines={1}>
                      {o.item}
                    </Text>
                    <Text
                      style={{ fontSize: 12, color: t.colors.textMuted, marginTop: 2 }}
                      numberOfLines={1}>
                      #{o.id} · {formatVehicle(o.vehicle)} · {formatMoney(o.amount)}
                    </Text>
                  </View>

                  {/* Status pill */}
                  <View
                    style={{
                      backgroundColor: c.bg,
                      paddingHorizontal: 9,
                      paddingVertical: 5,
                      borderRadius: 7,
                    }}>
                    <Text style={{ fontSize: 11, fontFamily: t.fonts.bodyBold, color: c.fg }}>
                      {ui.label}
                    </Text>
                  </View>
                </View>

                {/* Progress bar */}
                <View
                  style={{
                    marginTop: 10,
                    height: 6,
                    borderRadius: 4,
                    backgroundColor: t.colors.bg,
                    overflow: 'hidden',
                  }}>
                  <View style={{ width: `${ui.pct}%` as `${number}%`, height: '100%', backgroundColor: c.fill }} />
                </View>
              </Pressable>
            );
          })}
        </ScrollView>
      )}
    </View>
  );
}
