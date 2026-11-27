/**
 * A24 — Set up a repeat order (subscription). Frequency, quantity, next date and
 * an auto-reorder note → creates the subscription.
 */
import React, { useMemo, useState } from 'react';
import { View, ScrollView, Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import { Text, Icon, ScreenHeader } from '../../components';
import { useTheme } from '../../theme';
import { api } from '../../api';
import type { SubscriptionDoc } from '../../api/types';
import type { CustomerStackParamList } from '../../navigation/types';

type Freq = SubscriptionDoc['frequency'];
const FREQS: { key: Freq; label: string }[] = [
  { key: 'weekly', label: 'Weekly' },
  { key: 'monthly', label: 'Monthly' },
  { key: 'custom', label: 'Custom' },
];

export function SetupSubscriptionScreen({ route }: { route: RouteProp<CustomerStackParamList, 'SetupSubscription'> }) {
  const t = useTheme();
  const nav = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const p = route.params ?? {};
  const item = p.item ?? 'Dolo 650 strip';
  const shopName = p.shopName ?? 'Apollo Pharmacy';
  const shopId = p.shopId ?? 'shop_pharmacy';

  const [frequency, setFrequency] = useState<Freq>('monthly');
  const [qty, setQty] = useState(2);
  const [busy, setBusy] = useState(false);

  const next = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + (frequency === 'weekly' ? 7 : 30));
    return d;
  }, [frequency]);
  const nextLabel = next.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

  const submit = async () => {
    if (busy) return;
    setBusy(true);
    await api.createSubscription({ shopId, shopName, item, qty, frequency, nextDate: next.toISOString().slice(0, 10) });
    nav.replace('MySubscriptions');
  };

  const Label = ({ children }: { children: React.ReactNode }) => (
    <Text style={{ fontSize: 11, fontFamily: t.fonts.bodyBold, letterSpacing: 0.8, color: '#7A8B86', marginBottom: 8, textTransform: 'uppercase' }}>{children}</Text>
  );

  return (
    <View style={{ flex: 1, backgroundColor: t.colors.bg }}>
      <ScreenHeader title="Set up repeat order" onBack={() => nav.goBack()} />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 24 }}>
        {/* item */}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: t.colors.surface, borderWidth: 1, borderColor: t.colors.border, borderRadius: 16, padding: 14 }}>
          <View style={{ width: 52, height: 52, borderRadius: 12, backgroundColor: t.colors.brandSoft }} />
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 14.5, fontFamily: t.fonts.bodyBold, color: t.colors.text }}>{item}</Text>
            <Text style={{ fontSize: 12.5, color: t.colors.textMuted, marginTop: 1 }}>{shopName}</Text>
          </View>
        </View>

        {/* frequency */}
        <View>
          <Label>Frequency</Label>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {FREQS.map(f => {
              const on = f.key === frequency;
              return (
                <Pressable key={f.key} onPress={() => setFrequency(f.key)} style={{ flex: 1, alignItems: 'center', paddingVertical: 11, borderRadius: 11, backgroundColor: on ? t.colors.brand : t.colors.surface, borderWidth: on ? 0 : 1, borderColor: t.colors.border }}>
                  <Text style={{ fontSize: 13.5, fontFamily: on ? t.fonts.bodyBold : t.fonts.bodySemiBold, color: on ? t.colors.onBrand : t.colors.textMuted }}>{f.label}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* qty + next date */}
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}>
            <Label>Quantity</Label>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: t.colors.surface, borderWidth: 1, borderColor: t.colors.borderStrong, borderRadius: 13, paddingHorizontal: 14, height: 50 }}>
              <Text style={{ fontSize: 15, fontFamily: t.fonts.bodyBold, color: t.colors.text }}>{qty}</Text>
              <View style={{ flexDirection: 'row', gap: 6 }}>
                <Pressable onPress={() => setQty(q => Math.max(1, q - 1))} style={{ width: 26, height: 26, borderRadius: 7, backgroundColor: t.colors.surfaceAlt, alignItems: 'center', justifyContent: 'center' }}>
                  <Text style={{ fontSize: 17, fontFamily: t.fonts.bodyBold, color: t.colors.textMuted }}>−</Text>
                </Pressable>
                <Pressable onPress={() => setQty(q => q + 1)} style={{ width: 26, height: 26, borderRadius: 7, backgroundColor: t.colors.brandSoft, alignItems: 'center', justifyContent: 'center' }}>
                  <Text style={{ fontSize: 17, fontFamily: t.fonts.bodyBold, color: t.colors.brand }}>+</Text>
                </Pressable>
              </View>
            </View>
          </View>
          <View style={{ flex: 1 }}>
            <Label>Next date</Label>
            <View style={{ backgroundColor: t.colors.surface, borderWidth: 1, borderColor: t.colors.borderStrong, borderRadius: 13, paddingHorizontal: 14, height: 50, justifyContent: 'center' }}>
              <Text style={{ fontSize: 14.5, fontFamily: t.fonts.bodySemiBold, color: t.colors.text }}>{nextLabel}</Text>
            </View>
          </View>
        </View>

        {/* auto-reorder note */}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 11, backgroundColor: t.colors.brandSoft, borderWidth: 1, borderColor: '#CDE7E0', borderRadius: 14, padding: 13 }}>
          <Icon name="refresh" size={18} color={t.colors.brandDark} strokeWidth={2} />
          <Text style={{ flex: 1, fontSize: 12.5, lineHeight: 17, color: t.colors.brandDark }}>
            Re-orders automatically on each date. We'll remind you the day before — skip anytime.
          </Text>
        </View>
      </ScrollView>

      <View style={{ paddingTop: 12, paddingHorizontal: 16, paddingBottom: insets.bottom + 14, backgroundColor: t.colors.surface, borderTopWidth: 1, borderTopColor: t.colors.border }}>
        <Pressable onPress={submit} disabled={busy} style={{ backgroundColor: t.colors.brand, borderRadius: 15, paddingVertical: 16, alignItems: 'center', opacity: busy ? 0.6 : 1 }}>
          <Text style={{ fontSize: 16.5, fontFamily: t.fonts.display, color: t.colors.onBrand }}>Start subscription</Text>
        </Pressable>
      </View>
    </View>
  );
}
