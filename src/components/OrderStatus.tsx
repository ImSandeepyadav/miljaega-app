/**
 * Order status UI: EscrowBar (money-safety strip), OrderStepper (state machine
 * progress, contract §6) and StatusPill (single-state chip). Escrow language is
 * customer-facing: "held safely" / "released" / "refunded".
 */
import React from 'react';
import { View } from 'react-native';
import { useTheme, type AppColors, type Theme } from '../theme';
import { Text } from './Text';
import type { EscrowState, OrderStatus, OrderType } from '../api/types';

// ── Escrow bar ────────────────────────────────────────────────────────
const ESCROW: Record<EscrowState, { fg: keyof AppColors; bg: keyof AppColors; glyph: string; text: string }> = {
  held: { fg: 'brandDark', bg: 'brandSoft', glyph: '🔒', text: 'Your money is held safely — released only after you confirm pickup.' },
  released: { fg: 'success', bg: 'successSoft', glyph: '✅', text: 'Payment released to the shop. Order complete.' },
  refunded: { fg: 'danger', bg: 'dangerSoft', glyph: '↩️', text: 'Your money has been refunded in full.' },
};

export function EscrowBar({ state }: { state: EscrowState }) {
  const t = useTheme();
  const e = ESCROW[state];
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: t.spacing.sm,
        backgroundColor: t.colors[e.bg],
        borderRadius: t.radius.md,
        padding: t.spacing.md,
      }}>
      <Text style={{ fontSize: 18 }}>{e.glyph}</Text>
      <Text variant="bodyMedium" color={e.fg} style={{ flex: 1 }}>
        {e.text}
      </Text>
    </View>
  );
}

// ── Status pill ───────────────────────────────────────────────────────
const STATUS_META: Record<OrderStatus, { label: string; tone: keyof AppColors }> = {
  AWAITING_PAYMENT: { label: 'Awaiting payment', tone: 'textMuted' },
  PAID_HELD: { label: 'Paid — held safely', tone: 'brand' },
  SOURCING: { label: 'Sourcing part', tone: 'warning' },
  ARRIVED: { label: 'Part arrived', tone: 'warning' },
  READY: { label: 'Ready for pickup', tone: 'success' },
  COLLECTED: { label: 'Collected', tone: 'success' },
  COMPLETED: { label: 'Completed', tone: 'success' },
  PAYMENT_FAILED: { label: 'Payment failed', tone: 'danger' },
  CANCELLED: { label: 'Cancelled', tone: 'danger' },
  DISPUTED: { label: 'Disputed', tone: 'danger' },
  REFUNDED: { label: 'Refunded', tone: 'danger' },
};

export function StatusPill({ status }: { status: OrderStatus }) {
  const t = useTheme();
  const m = STATUS_META[status];
  return (
    <View
      style={{
        alignSelf: 'flex-start',
        backgroundColor: t.colors.surfaceAlt,
        borderRadius: t.radius.pill,
        paddingHorizontal: t.spacing.md,
        paddingVertical: t.spacing.xs,
      }}>
      <Text variant="label" color={m.tone}>
        {m.label}
      </Text>
    </View>
  );
}

// ── Stepper ───────────────────────────────────────────────────────────
const STEPS: Record<OrderType, { key: OrderStatus; label: string }[]> = {
  in_stock: [
    { key: 'PAID_HELD', label: 'Paid' },
    { key: 'READY', label: 'Ready' },
    { key: 'COLLECTED', label: 'Collected' },
    { key: 'COMPLETED', label: 'Done' },
  ],
  arrange: [
    { key: 'PAID_HELD', label: 'Paid' },
    { key: 'SOURCING', label: 'Sourcing' },
    { key: 'ARRIVED', label: 'Arrived' },
    { key: 'READY', label: 'Ready' },
    { key: 'COLLECTED', label: 'Collected' },
    { key: 'COMPLETED', label: 'Done' },
  ],
};

const ORDER: OrderStatus[] = [
  'AWAITING_PAYMENT', 'PAID_HELD', 'SOURCING', 'ARRIVED', 'READY', 'COLLECTED', 'COMPLETED',
];
const rank = (s: OrderStatus) => ORDER.indexOf(s);

export function OrderStepper({ type, status }: { type: OrderType; status: OrderStatus }) {
  const t = useTheme();
  const steps = STEPS[type];
  const current = rank(status);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
      {steps.map((step, i) => {
        const done = current >= rank(step.key);
        const active = status === step.key;
        return (
          <View key={step.key} style={{ flex: 1, alignItems: 'center' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', alignSelf: 'stretch' }}>
              <Connector filled={i > 0 && current >= rank(steps[i - 1].key)} t={t} hidden={i === 0} />
              <Dot done={done} active={active} t={t} />
              <Connector filled={current > rank(step.key)} t={t} hidden={i === steps.length - 1} />
            </View>
            <Text
              variant="caption"
              color={done ? 'text' : 'textFaint'}
              align="center"
              style={{ marginTop: 4 }}>
              {step.label}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

function Dot({ done, active, t }: { done: boolean; active: boolean; t: Theme }) {
  return (
    <View
      style={{
        width: active ? 16 : 12,
        height: active ? 16 : 12,
        borderRadius: 8,
        backgroundColor: done ? t.colors.brand : t.colors.border,
        borderWidth: active ? 3 : 0,
        borderColor: t.colors.brandSoft,
      }}
    />
  );
}

function Connector({ filled, hidden, t }: { filled: boolean; hidden: boolean; t: Theme }) {
  return (
    <View
      style={{
        flex: 1,
        height: 2,
        backgroundColor: hidden ? 'transparent' : filled ? t.colors.brand : t.colors.border,
      }}
    />
  );
}
