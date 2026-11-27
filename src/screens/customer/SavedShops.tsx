/**
 * A19 — Saved shops. Favourited shops (name, category, rating, area) with a
 * filled heart and a one-tap "Order again" that goes to A19b (direct order).
 */
import React, { useCallback, useState } from 'react';
import { View, ScrollView, Pressable } from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { Text, Icon, ScreenHeader, EmptyState } from '../../components';
import { useTheme } from '../../theme';
import { api } from '../../api';
import type { ShopDoc } from '../../api/types';

const cap = (s: string) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);

export function SavedShopsScreen() {
  const t = useTheme();
  const nav = useNavigation<any>();
  const [shops, setShops] = useState<ShopDoc[]>([]);

  const load = useCallback(() => {
    api.getSavedShops(api.getCurrentUid() ?? '').then(setShops);
  }, []);
  useFocusEffect(load);

  return (
    <View style={{ flex: 1, backgroundColor: t.colors.bg }}>
      <ScreenHeader title="Saved shops" subtitle="Reorder in one tap" onBack={() => nav.goBack()} />
      {shops.length === 0 ? (
        <EmptyState glyph="🤍" title="No saved shops yet" message="Tap the heart on a shop to save it here." />
      ) : (
        <ScrollView contentContainerStyle={{ padding: 16, gap: 11 }}>
          {shops.map(s => (
            <View
              key={s.id}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 12,
                backgroundColor: t.colors.surface,
                borderWidth: 1,
                borderColor: t.colors.border,
                borderRadius: 15,
                padding: 14,
                ...t.elevation.card,
              }}>
              <View style={{ width: 44, height: 44, borderRadius: 12, backgroundColor: t.colors.brandSoft, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ fontFamily: t.fonts.displayBold, fontSize: 18, color: t.colors.brand }}>{s.name.charAt(0)}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Text style={{ fontSize: 14.5, fontFamily: t.fonts.bodyBold, color: t.colors.text }} numberOfLines={1}>{s.name}</Text>
                  <Icon name="heart" size={15} color={t.colors.brand} fill strokeWidth={0} />
                </View>
                <Text style={{ fontSize: 12, color: t.colors.textMuted, marginTop: 1 }}>
                  <Text style={{ color: t.colors.warning, fontFamily: t.fonts.bodyBold }}>★ {s.rating.toFixed(1)}</Text>
                  {`  ·  ${cap(s.categories[0] ?? '')}  ·  ${s.area}`}
                </Text>
              </View>
              <Pressable
                onPress={() => nav.navigate('OrderAgain', { shopId: s.id })}
                style={{ backgroundColor: t.colors.brand, borderRadius: 10, paddingVertical: 8, paddingHorizontal: 12 }}>
                <Text style={{ fontSize: 12.5, fontFamily: t.fonts.bodyBold, color: t.colors.onBrand }}>Order again</Text>
              </Pressable>
            </View>
          ))}
        </ScrollView>
      )}
    </View>
  );
}
