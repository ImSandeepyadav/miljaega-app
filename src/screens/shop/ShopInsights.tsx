/**
 * B12 — Shop insights. Win rate, avg reply time, this week's received / replied /
 * missed, and the items in demand nearby.
 */
import React, { useEffect, useState } from 'react';
import { View, ScrollView } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Text, Icon, ScreenHeader, Loading } from '../../components';
import { useTheme } from '../../theme';
import { useShop } from '../../store/shop';
import { api } from '../../api';
import type { ShopInsights } from '../../api/types';

export function ShopInsightsScreen() {
  const t = useTheme();
  const nav = useNavigation();
  const { shop } = useShop();
  const shopId = shop?.id;
  const [data, setData] = useState<ShopInsights | null>(null);

  useEffect(() => {
    if (shopId) api.getShopInsights(shopId).then(setData);
  }, [shopId]);

  const Stat = ({ icon, value, label }: { icon: string; value: string; label: string }) => (
    <View style={{ flex: 1, backgroundColor: t.colors.surface, borderWidth: 1, borderColor: t.colors.border, borderRadius: 15, padding: 15, gap: 6 }}>
      <Icon name={icon} size={18} color={t.colors.brand} strokeWidth={2} />
      <Text style={{ fontFamily: t.fonts.displayBold, fontSize: 26, color: t.colors.text }}>{value}</Text>
      <Text style={{ fontSize: 12, color: t.colors.textFaint, fontFamily: t.fonts.bodySemiBold }}>{label}</Text>
    </View>
  );

  const Pillar = ({ value, label, color }: { value: number; label: string; color: string }) => (
    <View style={{ flex: 1, alignItems: 'center' }}>
      <Text style={{ fontFamily: t.fonts.displayBold, fontSize: 22, color }}>{value}</Text>
      <Text style={{ fontSize: 11.5, color: t.colors.textMuted, marginTop: 2 }}>{label}</Text>
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: t.colors.bg }}>
      <ScreenHeader title="Insights" subtitle="How your shop is doing" onBack={() => nav.goBack()} dark />
      {!data ? (
        <Loading />
      ) : (
        <ScrollView contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 24 }}>
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <Stat icon="target" value={`${data.winRatePct}%`} label="Win rate" />
            <Stat icon="clock" value={`${data.avgReplyMins} min`} label="Avg reply" />
          </View>

          {/* this week */}
          <View style={{ backgroundColor: t.colors.surface, borderWidth: 1, borderColor: t.colors.border, borderRadius: 15, padding: 16 }}>
            <Text style={{ fontSize: 11, fontFamily: t.fonts.bodyBold, letterSpacing: 0.9, color: '#7A8B86', marginBottom: 12, textTransform: 'uppercase' }}>This week</Text>
            <View style={{ flexDirection: 'row' }}>
              <Pillar value={data.received} label="Received" color={t.colors.text} />
              <Pillar value={data.replied} label="Replied" color={t.colors.success} />
              <Pillar value={data.missed} label="Missed" color={t.colors.danger} />
            </View>
          </View>

          {/* in demand */}
          <View>
            <Text style={{ fontSize: 11, fontFamily: t.fonts.bodyBold, letterSpacing: 0.9, color: '#7A8B86', marginBottom: 8, textTransform: 'uppercase' }}>In demand nearby</Text>
            <View style={{ backgroundColor: t.colors.surface, borderWidth: 1, borderColor: t.colors.border, borderRadius: 15, overflow: 'hidden' }}>
              {data.topItems.map((it, i) => (
                <View key={it.name} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 13, paddingHorizontal: 14, borderBottomWidth: i < data.topItems.length - 1 ? 1 : 0, borderBottomColor: '#F0F3F1' }}>
                  <View style={{ width: 28, height: 28, borderRadius: 8, backgroundColor: t.colors.brandSoft, alignItems: 'center', justifyContent: 'center' }}>
                    <Text style={{ fontSize: 12.5, fontFamily: t.fonts.bodyBold, color: t.colors.brand }}>{i + 1}</Text>
                  </View>
                  <Text style={{ flex: 1, fontSize: 14, fontFamily: t.fonts.bodySemiBold, color: t.colors.text }}>{it.name}</Text>
                  <Text style={{ fontSize: 12.5, fontFamily: t.fonts.bodyBold, color: t.colors.textMuted }}>{it.count} asks</Text>
                </View>
              ))}
            </View>
          </View>
        </ScrollView>
      )}
    </View>
  );
}
