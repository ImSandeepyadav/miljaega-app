/**
 * B6 — Order control. Advance an order through its state machine
 * (updateOrderStatus), verify pickup (B7), or cancel (cancelOrder → refund).
 */
import React, { useEffect, useState } from 'react';
import { View, ScrollView, Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, type NavigationProp, type RouteProp } from '@react-navigation/native';
import { Text, Icon, Loading } from '../../components';
import { useTheme } from '../../theme';
import { api } from '../../api';
import { formatMoney, formatVehicle } from '../../utils/format';
import type { OrderDoc, OrderStatus, ShopOrderStatusUpdate } from '../../api/types';
import type { ShopStackParamList } from '../../navigation/types';

type Nav = NavigationProp<ShopStackParamList>;
const CANCEL_REASONS = ['Out of stock', 'Wrong request', 'Customer no-show', 'Other'];

/** Next status the shop can set for this order, if any. */
function nextStatus(o: OrderDoc): ShopOrderStatusUpdate | null {
  if (o.type === 'arrange') {
    if (o.status === 'PAID_HELD') return 'SOURCING';
    if (o.status === 'SOURCING') return 'ARRIVED';
    if (o.status === 'ARRIVED') return 'READY';
  } else if (o.status === 'PAID_HELD') {
    return 'READY';
  }
  return null;
}
const STEP_LABEL: Record<ShopOrderStatusUpdate, string> = {
  SOURCING: 'Mark as sourcing',
  ARRIVED: 'Mark as arrived',
  READY: 'Mark ready for pickup',
};

// ── Vertical stepper model (design B6) ─────────────────────────────────
const RANK: OrderStatus[] = [
  'AWAITING_PAYMENT', 'PAID_HELD', 'SOURCING', 'ARRIVED', 'READY', 'COLLECTED', 'COMPLETED',
];
const rank = (s: OrderStatus) => RANK.indexOf(s);

const STEPS: Record<'in_stock' | 'arrange', { key: OrderStatus; label: string }[]> = {
  arrange: [
    { key: 'PAID_HELD', label: 'Accepted · payment held' },
    { key: 'SOURCING', label: 'Sourcing — mark when arrived' },
    { key: 'ARRIVED', label: 'Arrived — ready to hand over' },
    { key: 'READY', label: 'Ready · verify pickup code' },
    { key: 'COLLECTED', label: 'Handed over' },
  ],
  in_stock: [
    { key: 'PAID_HELD', label: 'Accepted · payment held' },
    { key: 'READY', label: 'Ready · verify pickup code' },
    { key: 'COLLECTED', label: 'Handed over' },
  ],
};

export function OrderControlScreen({ route }: { route: RouteProp<ShopStackParamList, 'OrderControl'> }) {
  const t = useTheme();
  const nav = useNavigation<Nav>();
  const insets = useSafeAreaInsets();
  const { orderId } = route.params;
  const [order, setOrder] = useState<OrderDoc | null>(null);
  const [busy, setBusy] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [reason, setReason] = useState<string>();

  useEffect(() => api.streamOrder(orderId, setOrder), [orderId]);

  if (!order) {
    return (
      <View style={{ flex: 1, backgroundColor: t.colors.bg, paddingTop: insets.top }}>
        <Loading />
      </View>
    );
  }

  const next = nextStatus(order);
  const canVerify = order.status === 'READY';
  const done = ['COMPLETED', 'CANCELLED', 'REFUNDED'].includes(order.status);
  const collected = order.status === 'COLLECTED';
  const current = rank(order.status);
  const steps = STEPS[order.type];
  const typeLabel = order.type === 'arrange' ? 'Can arrange' : 'In stock';
  const initial = (order.customerUid ?? 'C').slice(0, 1).toUpperCase();

  const escrow =
    order.escrowState === 'refunded'
      ? { text: 'Refunded', color: t.colors.danger, bg: t.colors.dangerSoft, ok: false }
      : order.escrowState === 'released'
      ? { text: 'Payment released', color: t.colors.success, bg: t.colors.successSoft, ok: true }
      : { text: 'Payment held', color: t.colors.success, bg: t.colors.successSoft, ok: true };

  const advance = async () => {
    if (!next) return;
    setBusy(true);
    try {
      await api.updateOrderStatus(orderId, next);
    } finally {
      setBusy(false);
    }
  };

  const cancel = async () => {
    if (!reason) return;
    setBusy(true);
    try {
      await api.cancelOrder(orderId, reason);
      setCancelling(false);
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: t.colors.bg }}>
      {/* Teal header */}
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
        <Pressable onPress={() => nav.goBack()} hitSlop={10}>
          <Icon name="chevron-left" size={22} color={t.colors.onBrand} strokeWidth={2.2} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 16, fontFamily: t.fonts.display, color: t.colors.onBrand }} numberOfLines={1}>
            Order #{order.id}
          </Text>
          <Text style={{ fontSize: 12, color: '#9FD3C8', marginTop: 1 }} numberOfLines={1}>
            {formatMoney(order.amount)} · {typeLabel}
          </Text>
        </View>
        <Pressable onPress={() => nav.navigate('ChatWithCustomer', { shopId: order.shopId })} hitSlop={10}>
          <Icon name="send" size={20} color={t.colors.onBrand} strokeWidth={2} />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32, gap: 14 }}>
        {/* Customer / trust card */}
        <View
          style={{
            backgroundColor: t.colors.surface,
            borderWidth: 1,
            borderColor: t.colors.border,
            borderRadius: 14,
            paddingVertical: 13,
            paddingHorizontal: 14,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 11,
          }}>
          <View
            style={{
              width: 34,
              height: 34,
              borderRadius: 17,
              backgroundColor: t.colors.infoSoft,
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            <Text style={{ fontSize: 15, fontFamily: t.fonts.bodyBold, color: t.colors.info }}>{initial}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 14, fontFamily: t.fonts.bodyBold, color: t.colors.text }}>Customer</Text>
            <Text style={{ fontSize: 12, color: t.colors.textMuted, marginTop: 1 }}>Safe to source for</Text>
          </View>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 5,
              backgroundColor: escrow.bg,
              paddingVertical: 4,
              paddingHorizontal: 9,
              borderRadius: 7,
            }}>
            <Icon
              name={escrow.ok ? 'check-sm' : 'alert-circle'}
              size={11}
              color={escrow.color}
              strokeWidth={3}
            />
            <Text style={{ fontSize: 10.5, fontFamily: t.fonts.bodyBold, color: escrow.color }}>{escrow.text}</Text>
          </View>
        </View>

        {/* Order details */}
        <View
          style={{
            backgroundColor: t.colors.surface,
            borderWidth: 1,
            borderColor: t.colors.border,
            borderRadius: 16,
            paddingHorizontal: 14,
          }}>
          <DetailRow label="Item" value={order.item} t={t} />
          <View style={{ height: 1, backgroundColor: t.colors.border }} />
          <DetailRow label="Vehicle" value={formatVehicle(order.vehicle)} t={t} />
          <View style={{ height: 1, backgroundColor: t.colors.border }} />
          <DetailRow label="Order value" value={formatMoney(order.amount)} t={t} />
          <View style={{ height: 1, backgroundColor: t.colors.border }} />
          <DetailRow label="You'll receive" value={formatMoney(order.shopPayout)} t={t} accent />
        </View>

        {/* Vertical status stepper */}
        <View
          style={{
            backgroundColor: t.colors.surface,
            borderWidth: 1,
            borderColor: t.colors.border,
            borderRadius: 16,
            paddingTop: 16,
            paddingHorizontal: 14,
            paddingBottom: 8,
          }}>
          {steps.map((step, i) => {
            const stepRank = rank(step.key);
            const isDone = current > stepRank;
            const isActive = current === stepRank;
            const isLast = i === steps.length - 1;
            const lineColor = isDone ? t.colors.brand : '#E4EAE8';
            return (
              <View key={step.key} style={{ flexDirection: 'row', gap: 13 }}>
                {/* rail */}
                <View style={{ alignItems: 'center' }}>
                  {isDone ? (
                    <View
                      style={{
                        width: 24,
                        height: 24,
                        borderRadius: 12,
                        backgroundColor: t.colors.brand,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}>
                      <Icon name="check" size={13} color={t.colors.onBrand} strokeWidth={3.4} />
                    </View>
                  ) : isActive ? (
                    <View style={{ width: 24, height: 24, alignItems: 'center', justifyContent: 'center' }}>
                      <View
                        style={{
                          position: 'absolute',
                          width: 32,
                          height: 32,
                          borderRadius: 16,
                          backgroundColor: 'rgba(224,163,43,0.18)',
                        }}
                      />
                      <View
                        style={{
                          width: 24,
                          height: 24,
                          borderRadius: 12,
                          backgroundColor: t.colors.warning,
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}>
                        <View style={{ width: 7, height: 7, borderRadius: 3.5, backgroundColor: '#fff' }} />
                      </View>
                    </View>
                  ) : (
                    <View
                      style={{
                        width: 24,
                        height: 24,
                        borderRadius: 12,
                        borderWidth: 2,
                        borderColor: '#D7E0DD',
                        backgroundColor: t.colors.surface,
                      }}
                    />
                  )}
                  {!isLast && <View style={{ width: 2, flex: 1, minHeight: 22, backgroundColor: lineColor }} />}
                </View>
                {/* label */}
                <View style={{ paddingBottom: isLast ? 0 : 16 }}>
                  <Text
                    style={{
                      fontSize: 14,
                      fontFamily: isActive || isDone ? t.fonts.bodyBold : t.fonts.bodySemiBold,
                      color: isActive ? '#B0771A' : isDone ? t.colors.text : '#9FB0AB',
                    }}>
                    {step.label}
                  </Text>
                </View>
              </View>
            );
          })}
        </View>

        {/* Collected state */}
        {collected ? (
          <View
            style={{
              backgroundColor: t.colors.successSoft,
              borderRadius: 14,
              padding: 14,
              gap: 3,
            }}>
            <Text style={{ fontSize: 13.5, fontFamily: t.fonts.bodyBold, color: t.colors.success }}>
              Collected — awaiting customer confirmation
            </Text>
            <Text style={{ fontSize: 12.5, color: t.colors.textMuted }}>
              Payout is released once the customer confirms.
            </Text>
          </View>
        ) : null}

        {/* Cancel panel */}
        {cancelling ? (
          <View
            style={{
              backgroundColor: t.colors.surface,
              borderWidth: 1,
              borderColor: t.colors.border,
              borderRadius: 16,
              padding: 14,
            }}>
            <Text style={{ fontSize: 16, fontFamily: t.fonts.display, color: t.colors.text }}>Cancel order?</Text>
            <Text style={{ fontSize: 12.5, color: t.colors.textMuted, marginTop: 3 }}>
              The customer is refunded in full.
            </Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
              {CANCEL_REASONS.map(r => {
                const sel = reason === r;
                return (
                  <Pressable
                    key={r}
                    onPress={() => setReason(r)}
                    style={{
                      backgroundColor: sel ? t.colors.brand : t.colors.surfaceAlt,
                      borderWidth: sel ? 0 : 1,
                      borderColor: t.colors.border,
                      paddingVertical: 8,
                      paddingHorizontal: 13,
                      borderRadius: 999,
                    }}>
                    <Text
                      style={{
                        fontSize: 13,
                        fontFamily: t.fonts.bodySemiBold,
                        color: sel ? t.colors.onBrand : t.colors.text,
                      }}>
                      {r}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <Pressable
              onPress={cancel}
              disabled={busy || !reason}
              style={{
                marginTop: 14,
                backgroundColor: reason ? t.colors.danger : t.colors.dangerSoft,
                borderRadius: 13,
                paddingVertical: 14,
                alignItems: 'center',
                opacity: busy ? 0.7 : 1,
              }}>
              <Text style={{ fontSize: 14, fontFamily: t.fonts.bodyBold, color: reason ? '#fff' : t.colors.danger }}>
                {busy ? 'Cancelling…' : 'Confirm cancellation'}
              </Text>
            </Pressable>
          </View>
        ) : null}

        {/* Primary action row */}
        {next || canVerify ? (
          <View style={{ flexDirection: 'row', gap: 10 }}>
            {next ? (
              <Pressable
                onPress={advance}
                disabled={busy}
                style={{
                  flex: 1,
                  backgroundColor: t.colors.brandDark,
                  borderRadius: 13,
                  paddingVertical: 14,
                  alignItems: 'center',
                  opacity: busy ? 0.7 : 1,
                }}>
                <Text style={{ fontSize: 14, fontFamily: t.fonts.bodyBold, color: '#fff' }}>
                  {busy ? 'Updating…' : STEP_LABEL[next]}
                </Text>
              </Pressable>
            ) : null}
            {canVerify ? (
              <Pressable
                onPress={() => nav.navigate('VerifyPickup', { orderId })}
                style={{
                  flex: 1,
                  backgroundColor: next ? t.colors.surface : t.colors.brandDark,
                  borderWidth: next ? 1.5 : 0,
                  borderColor: t.colors.border,
                  borderRadius: 13,
                  paddingVertical: 14,
                  alignItems: 'center',
                }}>
                <Text
                  style={{
                    fontSize: 14,
                    fontFamily: t.fonts.bodyBold,
                    color: next ? t.colors.textMuted : '#fff',
                  }}>
                  Verify pickup code
                </Text>
              </Pressable>
            ) : null}
          </View>
        ) : null}

        {/* Cancel link */}
        {!done && !collected ? (
          <Pressable onPress={() => setCancelling(c => !c)} style={{ alignItems: 'center', paddingVertical: 4 }}>
            <Text style={{ fontSize: 13.5, fontFamily: t.fonts.bodyBold, color: t.colors.danger }}>
              {cancelling
                ? 'Keep order'
                : order.type === 'arrange'
                ? "Can't arrange — cancel & refund"
                : 'Cancel order & refund'}
            </Text>
          </Pressable>
        ) : null}
      </ScrollView>
    </View>
  );
}

function DetailRow({
  label,
  value,
  t,
  accent,
}: {
  label: string;
  value: string;
  t: ReturnType<typeof useTheme>;
  accent?: boolean;
}) {
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
        paddingVertical: 13,
      }}>
      <Text style={{ fontSize: 13, color: t.colors.textMuted }}>{label}</Text>
      <Text
        style={{
          fontSize: 14,
          fontFamily: accent ? t.fonts.displayBold : t.fonts.bodySemiBold,
          color: accent ? t.colors.success : t.colors.text,
          flexShrink: 1,
          textAlign: 'right',
        }}
        numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}
