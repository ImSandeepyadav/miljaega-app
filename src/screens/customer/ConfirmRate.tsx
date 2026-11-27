/**
 * A10 — Confirm & rate. confirmReceipt releases the held payment to the shop;
 * then submitReview. raiseDispute is the escape hatch (→ refund flow).
 */
import React, { useEffect, useState } from 'react';
import { View, ScrollView, Pressable, ActivityIndicator } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Text, Icon, Rating, Chip, TextField } from '../../components';
import { useTheme } from '../../theme';
import { formatMoney } from '../../utils/format';
import { api } from '../../api';
import type { OrderDoc } from '../../api/types';
import type { CustomerStackParamList } from '../../navigation/types';

type Nav = NativeStackNavigationProp<CustomerStackParamList>;
const REVIEW_TAGS = ['Genuine part', 'Fair price', 'Quick', 'Polite', 'Would recommend'];

export function ConfirmRateScreen({ route }: { route: RouteProp<CustomerStackParamList, 'ConfirmRate'> }) {
  const t = useTheme();
  const nav = useNavigation<Nav>();
  const insets = useSafeAreaInsets();
  const { orderId } = route.params;
  const [order, setOrder] = useState<OrderDoc | null>(null);
  const [step, setStep] = useState<'confirm' | 'rate' | 'done'>('confirm');
  const [rating, setRating] = useState(5);
  const [tags, setTags] = useState<string[]>([]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  useEffect(() => api.streamOrder(orderId, o => {
    setOrder(o);
    if (o && (o.status === 'COMPLETED' || o.escrowState === 'released')) setStep(s => (s === 'confirm' ? 'rate' : s));
  }), [orderId]);

  const toggleTag = (tag: string) =>
    setTags(prev => (prev.includes(tag) ? prev.filter(x => x !== tag) : [...prev, tag]));

  const confirm = async () => {
    setBusy(true);
    setError(undefined);
    try {
      await api.confirmReceipt(orderId);
      setStep('rate');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not confirm. Try again.');
    } finally {
      setBusy(false);
    }
  };

  const submit = async () => {
    setBusy(true);
    try {
      await api.submitReview(orderId, rating, tags, text.trim() || undefined);
      setStep('done');
    } finally {
      setBusy(false);
    }
  };

  if (!order) {
    return (
      <View style={{ flex: 1, backgroundColor: t.colors.bg, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={t.colors.brand} />
      </View>
    );
  }

  // ── Header (white bar with back chevron + title) ─────────────────────────
  const header = (title: string) => (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 13,
        paddingHorizontal: 16,
        paddingTop: insets.top + 8,
        paddingBottom: 14,
        backgroundColor: t.colors.surface,
        borderBottomWidth: 1,
        borderBottomColor: t.colors.border,
      }}>
      <Pressable onPress={() => nav.goBack()} hitSlop={8}>
        <Icon name="chevron-left" size={22} color={t.colors.text} strokeWidth={2.2} />
      </Pressable>
      <Text style={{ fontSize: 16.5, fontFamily: t.fonts.display, color: t.colors.text }}>{title}</Text>
    </View>
  );

  // ── Full-screen success ("done") ─────────────────────────────────────────
  if (step === 'done') {
    return (
      <View style={{ flex: 1, backgroundColor: t.colors.bg }}>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32, gap: 14 }}>
          <View
            style={{
              width: 84,
              height: 84,
              borderRadius: 42,
              backgroundColor: t.colors.brandSoft,
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            <Text style={{ fontSize: 40 }}>🎉</Text>
          </View>
          <Text style={{ fontFamily: t.fonts.displayBold, fontSize: 24, color: t.colors.text }} align="center">
            Thanks for your review!
          </Text>
          <Text style={{ fontSize: 14, color: t.colors.textMuted, lineHeight: 20 }} align="center">
            Payment released to {order.shopName}. Ride safe!
          </Text>
        </View>
        <View style={{ paddingHorizontal: 16, paddingBottom: insets.bottom + 16 }}>
          <Pressable
            onPress={() => nav.navigate('Tabs', { screen: 'Orders' })}
            style={{ backgroundColor: t.colors.brand, borderRadius: 15, paddingVertical: 16, alignItems: 'center' }}>
            <Text style={{ fontSize: 16.5, fontFamily: t.fonts.display, color: t.colors.onBrand }}>Back to orders</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  // ── CONFIRM step ─────────────────────────────────────────────────────────
  if (step === 'confirm') {
    return (
      <View style={{ flex: 1, backgroundColor: t.colors.bg }}>
        {header('Got your order?')}

        <ScrollView contentContainerStyle={{ padding: 18, paddingHorizontal: 16, paddingBottom: 20, gap: 16 }}>
          {/* Part summary card */}
          <View
            style={{
              backgroundColor: t.colors.surface,
              borderWidth: 1,
              borderColor: t.colors.border,
              borderRadius: 16,
              padding: 16,
              flexDirection: 'row',
              gap: 13,
              alignItems: 'center',
            }}>
            <View
              style={{
                width: 56,
                height: 56,
                borderRadius: 12,
                backgroundColor: t.colors.brandSoft,
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <Icon name="box" size={26} color={t.colors.brand} strokeWidth={2} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 15, fontFamily: t.fonts.bodyBold, color: t.colors.text }}>{order.item}</Text>
              <Text style={{ fontSize: 13, color: t.colors.textMuted, marginTop: 2 }}>
                {order.shopName}
                {order.qualityLabel ? ` · ${order.qualityLabel}` : ''} · {formatMoney(order.amount)}
              </Text>
            </View>
          </View>

          {/* Confirm callout */}
          <View style={{ alignItems: 'center', paddingHorizontal: 8, paddingVertical: 4 }}>
            <Text style={{ fontFamily: t.fonts.display, fontSize: 20, color: t.colors.text }} align="center">
              Confirm to release payment
            </Text>
            <Text style={{ fontSize: 13.5, color: t.colors.textMuted, marginTop: 5, lineHeight: 19 }} align="center">
              Only tap confirm after you've checked your order. This releases {formatMoney(order.amount)} to {order.shopName}.
            </Text>
          </View>

          {error ? (
            <Text style={{ fontSize: 13, color: t.colors.danger }} align="center">
              {error}
            </Text>
          ) : null}
        </ScrollView>

        {/* Sticky footer */}
        <View
          style={{
            paddingHorizontal: 16,
            paddingTop: 12,
            paddingBottom: insets.bottom + 14,
            backgroundColor: t.colors.surface,
            borderTopWidth: 1,
            borderTopColor: t.colors.border,
            gap: 10,
          }}>
          <Pressable
            onPress={confirm}
            disabled={busy}
            style={{
              backgroundColor: t.colors.brand,
              borderRadius: 15,
              paddingVertical: 16,
              alignItems: 'center',
              shadowColor: t.colors.brand,
              shadowOpacity: 0.3,
              shadowRadius: 16,
              shadowOffset: { width: 0, height: 10 },
              elevation: 6,
              opacity: busy ? 0.8 : 1,
            }}>
            {busy ? (
              <ActivityIndicator color={t.colors.onBrand} />
            ) : (
              <Text style={{ fontSize: 16.5, fontFamily: t.fonts.display, color: t.colors.onBrand }}>
                Confirm receipt · release {formatMoney(order.amount)}
              </Text>
            )}
          </Pressable>
          <Pressable onPress={() => nav.navigate('ReportIssue', { orderId })} style={{ alignItems: 'center', paddingVertical: 8 }}>
            <Text style={{ fontSize: 13.5, fontFamily: t.fonts.bodyBold, color: t.colors.danger }}>
              Report issue / return
            </Text>
          </Pressable>
        </View>
      </View>
    );
  }

  // ── RATE step ────────────────────────────────────────────────────────────
  return (
    <View style={{ flex: 1, backgroundColor: t.colors.bg }}>
      {header(`Rate ${order.shopName}`)}

      <ScrollView contentContainerStyle={{ padding: 18, paddingHorizontal: 16, paddingBottom: 20, gap: 16 }}>
        {/* Rating card */}
        <View
          style={{
            backgroundColor: t.colors.surfaceAlt,
            borderWidth: 1,
            borderColor: t.colors.border,
            borderRadius: 16,
            padding: 16,
            alignItems: 'center',
            gap: 10,
          }}>
          <Text style={{ fontSize: 13, fontFamily: t.fonts.bodyBold, color: t.colors.textMuted }}>Rate this shop</Text>
          <Rating value={rating} interactive size={32} onChange={setRating} />
          <Text style={{ fontSize: 12.5, fontFamily: t.fonts.bodyBold, color: t.colors.brand }}>
            {rating >= 4 ? 'Sorted! 🎉' : rating === 3 ? 'Thanks for the feedback' : 'Sorry it fell short'}
          </Text>
        </View>

        {/* Tags */}
        <View>
          <Text style={{ fontSize: 12, letterSpacing: 0.9, fontFamily: t.fonts.bodyBold, color: t.colors.textFaint, marginBottom: 10 }}>
            WHAT STOOD OUT?
          </Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: t.spacing.sm }}>
            {REVIEW_TAGS.map(tag => (
              <Chip key={tag} label={tag} selected={tags.includes(tag)} onPress={() => toggleTag(tag)} />
            ))}
          </View>
        </View>

        {/* Note */}
        <TextField
          label="Add a note (optional)"
          placeholder="Tell others about this shop"
          value={text}
          onChangeText={setText}
          multiline
        />
      </ScrollView>

      {/* Sticky footer */}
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
          onPress={submit}
          disabled={busy}
          style={{
            backgroundColor: t.colors.brand,
            borderRadius: 15,
            paddingVertical: 16,
            alignItems: 'center',
            shadowColor: t.colors.brand,
            shadowOpacity: 0.3,
            shadowRadius: 16,
            shadowOffset: { width: 0, height: 10 },
            elevation: 6,
            opacity: busy ? 0.8 : 1,
          }}>
          {busy ? (
            <ActivityIndicator color={t.colors.onBrand} />
          ) : (
            <Text style={{ fontSize: 16.5, fontFamily: t.fonts.display, color: t.colors.onBrand }}>Submit review</Text>
          )}
        </Pressable>
      </View>
    </View>
  );
}
