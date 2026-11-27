/**
 * B10 — My catalog. Pre-priced common items (name, price, quality, ready-by),
 * each with an auto-reply toggle, plus a master "Auto-reply to matching
 * requests" switch. Matching requests get answered from the catalog instantly.
 */
import React, { useEffect, useState } from 'react';
import { View, ScrollView, Pressable, Switch } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Text, Icon, ScreenHeader, Loading, EmptyState } from '../../components';
import { useTheme } from '../../theme';
import { useShop } from '../../store/shop';
import { api } from '../../api';
import { formatMoney, formatReadyBy } from '../../utils/format';
import type { CatalogItem, QualityLabel } from '../../api/types';

const QUALITY_LABEL: Record<QualityLabel, string> = { genuine: 'Genuine', oem: 'OEM', aftermarket: 'Aftermarket', local: 'Local' };
const QUALITY_DOT: Record<QualityLabel, string> = { genuine: '#0F7B6C', oem: '#3B7DD8', aftermarket: '#7C8B86', local: '#E0A32B' };

export function MyCatalogScreen() {
  const t = useTheme();
  const nav = useNavigation<any>();
  const { shop } = useShop();
  const shopId = shop?.id;
  const [items, setItems] = useState<CatalogItem[]>([]);
  const [master, setMaster] = useState(true);

  useEffect(() => {
    if (!shopId) return;
    api.getCatalogAutoReply(shopId).then(setMaster);
    return api.streamCatalog(shopId, setItems);
  }, [shopId]);

  if (!shopId) {
    return (
      <View style={{ flex: 1, backgroundColor: t.colors.bg }}>
        <ScreenHeader title="My catalog" onBack={() => nav.goBack()} dark />
        <Loading />
      </View>
    );
  }

  const toggleMaster = (v: boolean) => {
    setMaster(v);
    api.setCatalogAutoReply(shopId, v);
  };

  return (
    <View style={{ flex: 1, backgroundColor: t.colors.bg }}>
      <ScreenHeader
        title="My catalog"
        subtitle="Answer matching requests instantly"
        onBack={() => nav.goBack()}
        dark
        right={
          <Pressable onPress={() => nav.navigate('AddCatalogItem')} hitSlop={8}>
            <Icon name="plus" size={22} color={t.colors.onBrand} strokeWidth={2.4} />
          </Pressable>
        }
      />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 24 }}>
        {/* master switch */}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: t.colors.surface, borderWidth: 1, borderColor: t.colors.border, borderRadius: 15, padding: 15 }}>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 14.5, fontFamily: t.fonts.bodyBold, color: t.colors.text }}>Auto-reply to matching requests</Text>
            <Text style={{ fontSize: 12, color: t.colors.textFaint, marginTop: 2 }}>Send your catalog price the moment a request matches.</Text>
          </View>
          <Switch value={master} onValueChange={toggleMaster} trackColor={{ true: t.colors.brand, false: t.colors.borderStrong }} thumbColor={t.colors.surface} />
        </View>

        {items.length === 0 ? (
          <EmptyState glyph="📦" title="No items yet" message="Add your common items with a price to auto-reply." actionLabel="Add item" onAction={() => nav.navigate('AddCatalogItem')} />
        ) : (
          items.map(it => (
            <View key={it.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: t.colors.surface, borderWidth: 1, borderColor: t.colors.border, borderRadius: 15, padding: 14 }}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 14.5, fontFamily: t.fonts.bodyBold, color: t.colors.text }} numberOfLines={1}>{it.name}</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 3 }}>
                  <Text style={{ fontSize: 15, fontFamily: t.fonts.display, color: t.colors.brandDark }}>{formatMoney(it.price)}</Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                    <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: QUALITY_DOT[it.qualityLabel] }} />
                    <Text style={{ fontSize: 11.5, fontFamily: t.fonts.bodySemiBold, color: t.colors.textMuted }}>{QUALITY_LABEL[it.qualityLabel]}</Text>
                  </View>
                  <Text style={{ fontSize: 11.5, color: t.colors.textFaint }}>· {formatReadyBy(it.readyBy) || 'Ready today'}</Text>
                </View>
              </View>
              <View style={{ alignItems: 'center', gap: 2 }}>
                <Switch value={it.autoReply} onValueChange={() => { api.toggleCatalogAutoReply(shopId, it.id); }} trackColor={{ true: t.colors.brand, false: t.colors.borderStrong }} thumbColor={t.colors.surface} />
                <Text style={{ fontSize: 10, color: t.colors.textFaint }}>auto</Text>
              </View>
            </View>
          ))
        )}
      </ScrollView>
    </View>
  );
}
