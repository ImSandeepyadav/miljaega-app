/**
 * A8 / A8b / A8c — Track order. ⚡order stream drives the escrow strip, status
 * stepper (in_stock vs arrange), and the next action (show pickup code / confirm
 * receipt / view refund).
 */
import React, { useEffect, useRef, useState } from 'react';
import { View, ScrollView, Pressable, Animated, Linking } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, type NavigationProp, type RouteProp } from '@react-navigation/native';
import { Text, Icon, Button, Loading } from '../../components';
import { useTheme, type Theme } from '../../theme';
import { api } from '../../api';
import { formatMoney, formatVehicle, formatReadyBy } from '../../utils/format';
import type { OrderDoc, OrderStatus, OrderType, EscrowState } from '../../api/types';
import type { CustomerStackParamList } from '../../navigation/types';

type Nav = NavigationProp<CustomerStackParamList>;

const TERMINAL = new Set<OrderStatus>(['COMPLETED', 'CANCELLED', 'REFUNDED']);

// ── Stepper logic (mirrors components/OrderStatus.tsx, kept intact) ─────────
const STEP_DEFS: Record<OrderType, { key: OrderStatus; title: string }[]> = {
  in_stock: [
    { key: 'PAID_HELD', title: 'Paid — held in escrow' },
    { key: 'READY', title: 'Ready for pickup — code shown' },
    { key: 'COLLECTED', title: 'Collected' },
    { key: 'COMPLETED', title: 'Order complete' },
  ],
  arrange: [
    { key: 'PAID_HELD', title: 'Paid — held in escrow' },
    { key: 'SOURCING', title: 'Shop is sourcing your item' },
    { key: 'ARRIVED', title: 'Item arrived at shop' },
    { key: 'READY', title: 'Ready for pickup — code shown' },
    { key: 'COLLECTED', title: 'Collected' },
    { key: 'COMPLETED', title: 'Order complete' },
  ],
};

const STEP_ORDER: OrderStatus[] = [
  'AWAITING_PAYMENT', 'PAID_HELD', 'SOURCING', 'ARRIVED', 'READY', 'COLLECTED', 'COMPLETED',
];
const rank = (s: OrderStatus) => STEP_ORDER.indexOf(s);

const ACTIVE_HINT: Partial<Record<OrderStatus, string>> = {
  PAID_HELD: 'Money held safely in escrow',
  SOURCING: 'Arranging it from the distributor',
  ARRIVED: 'Item received at the shop',
  READY: 'Your pickup code is ready',
  COLLECTED: 'Confirm receipt to finish',
};

function formatStamp(at: number): string {
  const d = new Date(at);
  const now = new Date();
  const time = d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false });
  const sameDay = d.toDateString() === now.toDateString();
  const day = sameDay ? 'Today' : d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  return `${day}, ${time}`;
}

// Pulsing white centre for the active (in-progress) step dot.
function PulseDot() {
  const a = useRef(new Animated.Value(0.55)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(a, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(a, { toValue: 0.55, duration: 700, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [a]);
  return (
    <Animated.View
      style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: '#fff', opacity: a, transform: [{ scale: a }] }}
    />
  );
}

function StepRow({ t, order, step, isLast }: { t: Theme; order: OrderDoc; step: { key: OrderStatus; title: string }; isLast: boolean }) {
  const current = rank(order.status);
  const done = current >= rank(step.key);
  const active = order.status === step.key;
  const passed = current > rank(step.key);

  const entry = (order.timeline ?? []).find(e => e.state === step.key);
  const subtitle = entry?.note
    ? entry.note
    : entry
      ? formatStamp(entry.at)
      : active
        ? ACTIVE_HINT[step.key] ?? ''
        : '';

  const dotBg = active ? t.colors.warning : done ? t.colors.brand : t.colors.surface;

  return (
    <View style={{ flexDirection: 'row', gap: 14 }}>
      <View style={{ alignItems: 'center' }}>
        <View style={{ width: 26, height: 26, alignItems: 'center', justifyContent: 'center' }}>
          {active ? (
            <View
              style={{
                position: 'absolute',
                width: 36,
                height: 36,
                borderRadius: 18,
                backgroundColor: 'rgba(224,163,43,0.18)',
              }}
            />
          ) : null}
          <View
            style={{
              width: 26,
              height: 26,
              borderRadius: 13,
              backgroundColor: dotBg,
              borderWidth: !done && !active ? 2 : 0,
              borderColor: '#D7E0DD',
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            {done && !active ? (
              <Icon name="check" size={14} color={t.colors.onBrand} strokeWidth={3.4} />
            ) : active ? (
              <PulseDot />
            ) : null}
          </View>
        </View>
        {!isLast ? (
          <View
            style={{
              width: 2,
              flex: 1,
              minHeight: 26,
              backgroundColor: passed ? t.colors.brand : '#E4EAE8',
            }}
          />
        ) : null}
      </View>

      <View style={{ flex: 1, paddingBottom: isLast ? 0 : 20 }}>
        <Text
          style={{
            fontSize: 14.5,
            fontFamily: done || active ? t.fonts.bodyBold : t.fonts.bodySemiBold,
            color: active ? '#B0771A' : done ? t.colors.text : '#9FB0AB',
          }}>
          {step.title}
        </Text>
        {subtitle ? (
          <Text style={{ fontSize: 12, color: t.colors.textFaint, marginTop: 2 }}>{subtitle}</Text>
        ) : null}
      </View>
    </View>
  );
}

export function TrackingScreen({ route }: { route: RouteProp<CustomerStackParamList, 'Tracking'> }) {
  const t = useTheme();
  const nav = useNavigation<Nav>();
  const insets = useSafeAreaInsets();
  const { orderId } = route.params;
  const [order, setOrder] = useState<OrderDoc | null>(null);

  useEffect(() => api.streamOrder(orderId, setOrder), [orderId]);

  if (!order) {
    return (
      <View style={{ flex: 1, backgroundColor: t.colors.bg }}>
        <Loading label="Loading your order…" />
      </View>
    );
  }

  const held = order.escrowState === 'held';
  const hasCode = order.pickupCode !== '0000' && !TERMINAL.has(order.status);
  const canConfirm = held && ['PAID_HELD', 'READY', 'COLLECTED'].includes(order.status);
  const refunded = order.escrowState === 'refunded';
  const cancellable = held && ['PAID_HELD', 'SOURCING', 'ARRIVED', 'READY'].includes(order.status);
  // A8c — live delivery view once the order is moving and an OTP exists.
  const showDelivery = held && !TERMINAL.has(order.status) && order.pickupCode !== '0000';

  const arrange = order.type === 'arrange';
  const steps = STEP_DEFS[order.type];

  // Escrow strip treatment by state (all render the real amount).
  const escrow: Record<EscrowState, { icon: string; label: string; hint: string; bg: string; border: string; fg: string; hintFg: string }> = {
    held: {
      icon: 'lock',
      label: `${formatMoney(order.amount)} held safely`,
      hint: 'Released after pickup',
      bg: t.colors.brandSoft,
      border: '#CDE7E0',
      fg: t.colors.brandDark,
      hintFg: '#3A756A',
    },
    released: {
      icon: 'check-circle',
      label: `${formatMoney(order.amount)} released`,
      hint: 'Order complete',
      bg: t.colors.successSoft,
      border: t.colors.successSoft,
      fg: t.colors.success,
      hintFg: t.colors.success,
    },
    refunded: {
      icon: 'info',
      label: `${formatMoney(order.amount)} refunded`,
      hint: 'Full refund',
      bg: t.colors.dangerSoft,
      border: t.colors.dangerSoft,
      fg: t.colors.danger,
      hintFg: t.colors.danger,
    },
  };
  const e = escrow[order.escrowState];

  const readyByLabel = formatReadyBy(order.readyBy);
  const showReadyBy = !!readyByLabel && !TERMINAL.has(order.status);

  return (
    <View style={{ flex: 1, backgroundColor: t.colors.bg }}>
      {/* Header */}
      <View style={{ paddingTop: insets.top, backgroundColor: t.colors.surface, borderBottomWidth: 1, borderColor: t.colors.border }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 13, paddingHorizontal: 16, paddingTop: 14, paddingBottom: 14 }}>
          <Pressable onPress={() => nav.goBack()} hitSlop={8}>
            <Icon name="chevron-left" size={22} color={t.colors.text} strokeWidth={2.2} />
          </Pressable>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 16.5, fontFamily: t.fonts.display, color: t.colors.text }} numberOfLines={1}>
              {order.item}
            </Text>
            <Text style={{ fontSize: 12, color: t.colors.textFaint, marginTop: 1 }} numberOfLines={1}>
              Order #{order.id.slice(0, 6).toUpperCase()} · {order.shopName}
            </Text>
          </View>
          <View
            style={{
              backgroundColor: arrange ? t.colors.warning : t.colors.brand,
              paddingHorizontal: 9,
              paddingVertical: 5,
              borderRadius: 8,
            }}>
            <Text style={{ fontSize: 11, fontFamily: t.fonts.bodyBold, color: t.colors.onBrand }}>
              {arrange ? 'Can arrange' : 'In stock'}
            </Text>
          </View>
        </View>
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 24, gap: 14 }}>
        {/* Escrow strip */}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 9,
            backgroundColor: e.bg,
            borderWidth: 1,
            borderColor: e.border,
            borderRadius: 12,
            paddingHorizontal: 13,
            paddingVertical: 11,
          }}>
          <Icon name={e.icon} size={17} color={e.fg} strokeWidth={2} />
          <Text style={{ fontSize: 13, fontFamily: t.fonts.bodyBold, color: e.fg }}>{e.label}</Text>
          <Text style={{ fontSize: 12, color: e.hintFg, marginLeft: 'auto' }}>{e.hint}</Text>
        </View>

        {/* A8c — live delivery: map, rider, OTP */}
        {showDelivery ? (
          <>
            {/* Stylized live map */}
            <View style={{ height: 150, borderRadius: 16, borderWidth: 1, borderColor: t.colors.border, backgroundColor: '#E8F0EE', overflow: 'hidden' }}>
              <View style={{ position: 'absolute', left: 34, top: 108, width: 250, height: 3, backgroundColor: t.colors.brand, borderRadius: 2, opacity: 0.5, transform: [{ rotate: '-28deg' }] }} />
              <View style={{ position: 'absolute', left: 40, top: 92, width: 30, height: 30, borderRadius: 15, backgroundColor: t.colors.brand, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: '#fff' }}>
                <Icon name="send" size={13} color={t.colors.onBrand} strokeWidth={2} />
              </View>
              <View style={{ position: 'absolute', right: 46, top: 28 }}>
                <Icon name="pin-filled" size={30} color={t.colors.danger} fill strokeWidth={0} />
              </View>
              <View style={{ position: 'absolute', top: 12, right: 12, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: t.colors.surface, borderRadius: 20, paddingVertical: 6, paddingHorizontal: 12, ...t.elevation.card }}>
                <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: '#22A366' }} />
                <Text style={{ fontSize: 12, fontFamily: t.fonts.bodyBold, color: t.colors.text }}>ETA 12 min</Text>
              </View>
            </View>

            {/* Rider card */}
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: t.colors.surface, borderWidth: 1, borderColor: t.colors.border, borderRadius: 16, padding: 14 }}>
              <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: t.colors.brandSoft, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name="user" size={22} color={t.colors.brand} strokeWidth={2} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 14.5, fontFamily: t.fonts.bodyBold, color: t.colors.text }}>Rakesh · delivery</Text>
                <Text style={{ fontSize: 12, color: t.colors.textMuted, marginTop: 1 }}>
                  <Text style={{ color: t.colors.warning, fontFamily: t.fonts.bodyBold }}>★ 4.8</Text>
                  {`  ·  ${order.shopName}`}
                </Text>
              </View>
              <Pressable onPress={() => Linking.openURL('tel:+919810000000')} style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: t.colors.brand, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name="phone" size={18} color={t.colors.onBrand} strokeWidth={2} />
              </Pressable>
            </View>

            {/* Delivery OTP */}
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#FFFBF3', borderWidth: 1, borderColor: '#ECC878', borderRadius: 14, paddingVertical: 13, paddingHorizontal: 14 }}>
              <Text style={{ flex: 1, fontSize: 12.5, color: '#8A6A2A' }}>Give this OTP to the delivery person</Text>
              <Text style={{ fontFamily: t.fonts.displayBold, fontSize: 20, color: '#B0771A', letterSpacing: 3 }}>{order.pickupCode}</Text>
            </View>
          </>
        ) : null}

        {/* Status stepper */}
        <View
          style={{
            backgroundColor: t.colors.surface,
            borderWidth: 1,
            borderColor: t.colors.border,
            borderRadius: 16,
            paddingHorizontal: 16,
            paddingTop: 18,
            paddingBottom: 10,
          }}>
          {steps.map((step, i) => (
            <StepRow key={step.key} t={t} order={order} step={step} isLast={i === steps.length - 1} />
          ))}
        </View>

        {/* Shop card */}
        <Pressable
          onPress={() => nav.navigate('ShopProfile', { shopId: order.shopId })}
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
          <View
            style={{
              width: 42,
              height: 42,
              borderRadius: 12,
              backgroundColor: '#F6E6C4',
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            <Text style={{ fontFamily: t.fonts.displayBold, fontSize: 18, color: '#B0771A' }}>
              {(order.shopName || '?').charAt(0).toUpperCase()}
            </Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 14.5, fontFamily: t.fonts.bodyBold, color: t.colors.text }} numberOfLines={1}>
              {order.shopName}
            </Text>
            <Text style={{ fontSize: 12, color: t.colors.textMuted, marginTop: 1 }} numberOfLines={1}>
              For {formatVehicle(order.vehicle)}
            </Text>
          </View>
          <View
            style={{
              width: 40,
              height: 40,
              borderRadius: 20,
              backgroundColor: t.colors.brandSoft,
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            <Icon name="phone" size={18} color={t.colors.brand} strokeWidth={2} />
          </View>
        </Pressable>

        {/* Ready-by / auto-refund notice */}
        {showReadyBy ? (
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 10,
              backgroundColor: '#FFF7EC',
              borderWidth: 1,
              borderColor: '#F0DCB4',
              borderRadius: 12,
              paddingHorizontal: 13,
              paddingVertical: 11,
            }}>
            <Icon name="alert-circle" size={16} color="#B0771A" strokeWidth={2} />
            <Text style={{ flex: 1, fontSize: 12.5, color: '#8A6A2A' }}>
              <Text style={{ fontSize: 12.5, fontFamily: t.fonts.bodyBold, color: '#B0771A' }}>{readyByLabel}.</Text>
              {' '}Auto-refund if not ready by then.
            </Text>
          </View>
        ) : null}

        {/* Actions (logic unchanged) */}
        <View style={{ gap: 10, marginTop: 4 }}>
          {hasCode ? (
            <Button label="Show pickup code" onPress={() => nav.navigate('PickupCode', { orderId })} />
          ) : null}
          {canConfirm ? (
            <Button
              label="I've collected it — confirm & rate"
              onPress={() => nav.navigate('ConfirmRate', { orderId })}
              variant={hasCode ? 'secondary' : 'primary'}
            />
          ) : null}
          {refunded ? (
            <Button label="View refund status" onPress={() => nav.navigate('RefundStatus', { orderId })} variant="secondary" />
          ) : null}
          <Button label="View invoice" onPress={() => nav.navigate('Invoice', { orderId })} variant="ghost" />
          {cancellable ? (
            <Pressable onPress={() => nav.navigate('CancelOrder', { orderId })} style={{ alignItems: 'center', paddingVertical: 6 }}>
              <Text style={{ fontSize: 13.5, fontFamily: t.fonts.bodyBold, color: t.colors.danger }}>Cancel order</Text>
            </Pressable>
          ) : null}
        </View>
      </ScrollView>
    </View>
  );
}
