/**
 * A16 — Refund status. Shows the refund/dispute state for an order.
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
import type { DisputeDoc, OrderDoc } from '../../api/types';
import type { CustomerStackParamList } from '../../navigation/types';

export function RefundStatusScreen({ route }: { route: RouteProp<CustomerStackParamList, 'RefundStatus'> }) {
  const t = useTheme();
  const nav = useNavigation();
  const insets = useSafeAreaInsets();
  const { orderId } = route.params;
  const [order, setOrder] = useState<OrderDoc | null>(null);
  const [dispute, setDispute] = useState<DisputeDoc | null>(null);

  useEffect(() => api.streamOrder(orderId, setOrder), [orderId]);
  useEffect(() => {
    api.getDispute(orderId).then(setDispute);
  }, [orderId]);

  if (!order) {
    return (
      <View style={{ flex: 1, backgroundColor: t.colors.bg, alignItems: 'center', justifyContent: 'center' }}>
        <Loading />
      </View>
    );
  }

  const refunded = order.escrowState === 'refunded';
  const disputed = order.status === 'DISPUTED';

  // Refund timeline: initiated → processing (with bank) → credited to UPI.
  const refundEntry = order.timeline.find(e => e.state === 'REFUNDED');
  const initiatedAt = refundEntry?.at ?? order.updatedAt;
  const fmtTime = (ms: number) => {
    const d = new Date(ms);
    const time = d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false });
    const sameDay = new Date().toDateString() === d.toDateString();
    return sameDay ? `Today, ${time}` : d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) + `, ${time}`;
  };

  // Circle for a timeline node: 'done' (green + check), 'active' (green + glow dot), 'pending' (outline).
  const Node = ({ state, last }: { state: 'done' | 'active' | 'pending'; last?: boolean }) => (
    <View style={{ alignItems: 'center' }}>
      {state === 'done' ? (
        <View
          style={{
            width: 26,
            height: 26,
            borderRadius: 13,
            backgroundColor: t.colors.brand,
            alignItems: 'center',
            justifyContent: 'center',
          }}>
          <Icon name="check" size={14} color={t.colors.onBrand} strokeWidth={3.4} />
        </View>
      ) : state === 'active' ? (
        <View
          style={{
            width: 26,
            height: 26,
            borderRadius: 13,
            backgroundColor: t.colors.brand,
            alignItems: 'center',
            justifyContent: 'center',
            shadowColor: t.colors.brand,
            shadowOpacity: 0.15,
            shadowRadius: 5,
            shadowOffset: { width: 0, height: 0 },
            elevation: 3,
          }}>
          <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: t.colors.onBrand }} />
        </View>
      ) : (
        <View style={{ width: 26, height: 26, borderRadius: 13, borderWidth: 2, borderColor: '#D7E0DD', backgroundColor: t.colors.surface }} />
      )}
      {!last && (
        <View
          style={{
            width: 2,
            flex: 1,
            minHeight: 26,
            backgroundColor: state === 'done' ? t.colors.brand : '#E4EAE8',
          }}
        />
      )}
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: t.colors.bg }}>
      {/* Header */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 13,
          paddingHorizontal: 16,
          paddingTop: insets.top + 12,
          paddingBottom: 14,
          backgroundColor: t.colors.surface,
          borderBottomWidth: 1,
          borderBottomColor: t.colors.border,
        }}>
        <Pressable onPress={() => nav.goBack()} hitSlop={8}>
          <Icon name="chevron-left" size={22} color={t.colors.text} strokeWidth={2.2} />
        </Pressable>
        <Text style={{ fontSize: 16.5, fontFamily: t.fonts.display, color: t.colors.text }}>Refund</Text>
      </View>

      <ScrollView contentContainerStyle={{ paddingTop: 18, paddingHorizontal: 16, paddingBottom: 20, gap: 16 }}>
        {!refunded && !disputed ? (
          /* Good-standing: no refund needed */
          <View
            style={{
              backgroundColor: t.colors.surface,
              borderWidth: 1,
              borderColor: t.colors.border,
              borderRadius: 16,
              padding: 22,
              alignItems: 'center',
              gap: 10,
            }}>
            <Icon name="check-circle" size={34} color={t.colors.brand} strokeWidth={2} />
            <Text style={{ fontFamily: t.fonts.display, fontSize: 18, color: t.colors.text }}>No refund needed</Text>
            <Text style={{ fontSize: 13, color: t.colors.textMuted, textAlign: 'center' }}>
              This order is in good standing.
            </Text>
          </View>
        ) : (
          <>
            {/* Refund amount card */}
            <View
              style={{
                backgroundColor: t.colors.surface,
                borderWidth: 1,
                borderColor: t.colors.border,
                borderRadius: 16,
                padding: 18,
                alignItems: 'center',
              }}>
              <Text style={{ fontSize: 13, color: t.colors.textFaint, fontFamily: t.fonts.bodySemiBold }}>
                Refund amount
              </Text>
              <Text style={{ fontFamily: t.fonts.displayBold, fontSize: 34, color: t.colors.text, marginTop: 4 }}>
                {formatMoney(order.amount)}
              </Text>
              <Text style={{ fontSize: 13, color: t.colors.textMuted, marginTop: 4, textAlign: 'center' }}>
                {order.item} · {order.shopName}
              </Text>
            </View>

            {/* Refund timeline */}
            <View
              style={{
                backgroundColor: t.colors.surface,
                borderWidth: 1,
                borderColor: t.colors.border,
                borderRadius: 16,
                paddingTop: 18,
                paddingHorizontal: 16,
                paddingBottom: 10,
              }}>
              {/* Step 1 — initiated */}
              <View style={{ flexDirection: 'row', gap: 14 }}>
                <Node state="done" />
                <View style={{ paddingBottom: 24 }}>
                  <Text style={{ fontSize: 14.5, fontFamily: t.fonts.bodyBold, color: t.colors.text }}>
                    Refund initiated
                  </Text>
                  <Text style={{ fontSize: 12, color: t.colors.textFaint, marginTop: 2 }}>{fmtTime(initiatedAt)}</Text>
                </View>
              </View>

              {/* Step 2 — processing with bank */}
              <View style={{ flexDirection: 'row', gap: 14 }}>
                <Node state={refunded ? 'done' : 'active'} />
                <View style={{ paddingBottom: 24 }}>
                  <Text
                    style={{
                      fontSize: 14.5,
                      fontFamily: t.fonts.bodyBold,
                      color: refunded ? t.colors.text : t.colors.brand,
                    }}>
                    Processing
                  </Text>
                  <Text style={{ fontSize: 12, color: t.colors.textFaint, marginTop: 2 }}>With your bank now</Text>
                </View>
              </View>

              {/* Step 3 — credited */}
              <View style={{ flexDirection: 'row', gap: 14 }}>
                <Node state={refunded ? 'done' : 'pending'} last />
                <View>
                  <Text
                    style={{
                      fontSize: 14.5,
                      fontFamily: refunded ? t.fonts.bodyBold : t.fonts.bodySemiBold,
                      color: refunded ? t.colors.text : '#9FB0AB',
                    }}>
                    Credited to Google Pay UPI
                  </Text>
                  <Text style={{ fontSize: 12, color: refunded ? t.colors.textFaint : '#9FB0AB', marginTop: 2 }}>
                    Usually within 1–2 days
                  </Text>
                </View>
              </View>
            </View>

            {/* Reassurance strip */}
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 10,
                backgroundColor: t.colors.brandSoft,
                borderWidth: 1,
                borderColor: '#CDE7E0',
                borderRadius: 13,
                paddingVertical: 13,
                paddingHorizontal: 14,
              }}>
              <Icon name="check-circle" size={18} color={t.colors.brandDark} strokeWidth={2} />
              <Text style={{ flex: 1, fontSize: 12.5, color: t.colors.brandDark, lineHeight: 17.5 }}>
                {dispute
                  ? `Your money is safe — held in escrow while we resolve “${dispute.reason}”. It’s coming straight back to you.`
                  : 'Your money is safe. It never left escrow — it’s coming straight back to you.'}
              </Text>
            </View>
          </>
        )}
      </ScrollView>
    </View>
  );
}
