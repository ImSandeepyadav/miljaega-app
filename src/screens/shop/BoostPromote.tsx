/**
 * B14 — Boost & promote. Pay to rank higher in customers' replies for a period.
 * Low-key, optional: explainer, per-day plan picker, what it does, confirm.
 */
import React, { useEffect, useState } from 'react';
import { View, ScrollView, Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Text, Icon, ScreenHeader } from '../../components';
import { useTheme } from '../../theme';
import { useShop } from '../../store/shop';
import { api } from '../../api';
import { formatMoney } from '../../utils/format';
import type { BoostDoc } from '../../api/types';

const PLANS = [
  { plan: 'Lite', perDay: 2900, days: 3 },
  { plan: 'Standard', perDay: 4900, days: 7 },
  { plan: 'Pro', perDay: 9900, days: 14 },
];
const WHAT = [
  'Your replies show higher in the customer’s compare list.',
  'A subtle "Promoted" tag — never pushy.',
  'Runs for the chosen days, then stops automatically.',
];

export function BoostPromoteScreen() {
  const t = useTheme();
  const nav = useNavigation();
  const insets = useSafeAreaInsets();
  const { shop } = useShop();
  const shopId = shop?.id;
  const [selected, setSelected] = useState(1);
  const [active, setActive] = useState<BoostDoc | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (shopId) api.getBoost(shopId).then(setActive);
  }, [shopId]);

  const plan = PLANS[selected];
  const total = plan.perDay * plan.days;

  const confirm = async () => {
    if (!shopId || busy) return;
    setBusy(true);
    await api.createBoost(shopId, plan.plan, plan.perDay, plan.days);
    const b = await api.getBoost(shopId);
    setActive(b);
    setBusy(false);
  };

  return (
    <View style={{ flex: 1, backgroundColor: t.colors.bg }}>
      <ScreenHeader title="Boost & promote" onBack={() => nav.goBack()} dark />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 24 }}>
        {/* hero */}
        <View style={{ alignItems: 'center', gap: 10 }}>
          <View style={{ width: 68, height: 68, borderRadius: 20, backgroundColor: t.colors.brandSoft, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="bolt" size={32} color={t.colors.brand} fill strokeWidth={0} />
          </View>
          <Text style={{ fontFamily: t.fonts.displayBold, fontSize: 22, color: t.colors.text }}>Boost your replies</Text>
          <Text style={{ fontSize: 13.5, color: t.colors.textMuted, textAlign: 'center', lineHeight: 19, maxWidth: 300 }}>
            Appear higher in customers’ replies for a period. Optional, and easy to stop.
          </Text>
        </View>

        {active?.active ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: t.colors.successSoft, borderRadius: 13, padding: 14 }}>
            <Icon name="check-circle" size={19} color={t.colors.success} strokeWidth={2} />
            <Text style={{ flex: 1, fontSize: 13, fontFamily: t.fonts.bodyBold, color: t.colors.success }}>
              Boost active — {active.plan} · {formatMoney(active.perDay)}/day
            </Text>
          </View>
        ) : null}

        {/* plan picker */}
        <View style={{ gap: 10 }}>
          {PLANS.map((p, i) => {
            const on = i === selected;
            return (
              <Pressable
                key={p.plan}
                onPress={() => setSelected(i)}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: t.colors.surface, borderWidth: on ? 1.5 : 1, borderColor: on ? t.colors.brand : t.colors.border, borderRadius: 14, padding: 15 }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 15, fontFamily: t.fonts.bodyBold, color: t.colors.text }}>{p.plan}</Text>
                  <Text style={{ fontSize: 12.5, color: t.colors.textMuted, marginTop: 1 }}>{formatMoney(p.perDay)}/day · {p.days} days</Text>
                </View>
                <Text style={{ fontFamily: t.fonts.displayBold, fontSize: 17, color: t.colors.brandDark }}>{formatMoney(p.perDay * p.days)}</Text>
                <View style={{ width: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? t.colors.brand : t.colors.surface, borderWidth: on ? 0 : 2, borderColor: '#D7E0DD' }}>
                  {on ? <Icon name="check" size={12} color={t.colors.onBrand} strokeWidth={3.4} /> : null}
                </View>
              </Pressable>
            );
          })}
        </View>

        {/* what it does */}
        <View style={{ backgroundColor: t.colors.surface, borderWidth: 1, borderColor: t.colors.border, borderRadius: 15, padding: 15, gap: 11 }}>
          <Text style={{ fontSize: 11, fontFamily: t.fonts.bodyBold, letterSpacing: 0.9, color: '#7A8B86', textTransform: 'uppercase' }}>What it does</Text>
          {WHAT.map(w => (
            <View key={w} style={{ flexDirection: 'row', gap: 9 }}>
              <Icon name="check-sm" size={16} color={t.colors.brand} strokeWidth={3} />
              <Text style={{ flex: 1, fontSize: 13, color: '#3E4E49', lineHeight: 18 }}>{w}</Text>
            </View>
          ))}
        </View>
      </ScrollView>

      <View style={{ paddingTop: 12, paddingHorizontal: 16, paddingBottom: insets.bottom + 14, backgroundColor: t.colors.surface, borderTopWidth: 1, borderTopColor: t.colors.border }}>
        <Pressable onPress={confirm} disabled={busy} style={{ backgroundColor: t.colors.brandDark, borderRadius: 15, paddingVertical: 16, alignItems: 'center', opacity: busy ? 0.6 : 1 }}>
          <Text style={{ fontSize: 16.5, fontFamily: t.fonts.display, color: t.colors.onBrand }}>
            {active?.active ? 'Update boost' : `Boost for ${formatMoney(total)}`}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}
