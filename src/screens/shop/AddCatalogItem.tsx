/**
 * B11 — Add a catalog item. Name, price, quality, ready-by, optional photo →
 * addCatalogItem (auto-reply on by default).
 */
import React, { useState } from 'react';
import { View, ScrollView, Pressable, TextInput, KeyboardAvoidingView, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Text, ScreenHeader, TextField, PhotoPicker } from '../../components';
import { useTheme } from '../../theme';
import { useShop } from '../../store/shop';
import { api } from '../../api';
import type { QualityLabel } from '../../api/types';

const QUALITY: QualityLabel[] = ['genuine', 'oem', 'aftermarket', 'local'];
const QUALITY_LABEL: Record<QualityLabel, string> = { genuine: 'Genuine', oem: 'OEM', aftermarket: 'Aftermarket', local: 'Local' };
const QUALITY_DOT: Record<QualityLabel, string> = { genuine: '#0F7B6C', oem: '#3B7DD8', aftermarket: '#7C8B86', local: '#E0A32B' };
const READY: { key: string; label: string }[] = [
  { key: 'today', label: 'Today' },
  { key: '2_days', label: '2 days' },
  { key: '3_4_days', label: '3–4 days' },
];

export function AddCatalogItemScreen() {
  const t = useTheme();
  const nav = useNavigation();
  const insets = useSafeAreaInsets();
  const { shop } = useShop();
  const [name, setName] = useState('');
  const [rupees, setRupees] = useState('');
  const [quality, setQuality] = useState<QualityLabel>('genuine');
  const [readyBy, setReadyBy] = useState('today');
  const [photo, setPhoto] = useState<string>();
  const [busy, setBusy] = useState(false);

  const paise = Math.round((Number(rupees) || 0) * 100);
  const valid = name.trim().length > 0 && paise > 0;

  const submit = async () => {
    if (!valid || !shop || busy) return;
    setBusy(true);
    await api.addCatalogItem(shop.id, { name: name.trim(), price: paise, qualityLabel: quality, readyBy, autoReply: true });
    nav.goBack();
  };

  const Label = ({ children }: { children: React.ReactNode }) => (
    <Text style={{ fontSize: 11, fontFamily: t.fonts.bodyBold, letterSpacing: 0.9, color: '#7A8B86', marginBottom: 8, textTransform: 'uppercase' }}>{children}</Text>
  );

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: t.colors.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScreenHeader title="Add catalog item" onBack={() => nav.goBack()} dark />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 24 }} keyboardShouldPersistTaps="handled">
        <View>
          <Label>Item name</Label>
          <TextField value={name} onChangeText={setName} placeholder="e.g. Type-C charger 65W" />
        </View>

        <View>
          <Label>Price</Label>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: t.colors.surface, borderWidth: 1, borderColor: t.colors.borderStrong, borderRadius: 13, paddingHorizontal: 14, height: 52 }}>
            <Text style={{ fontSize: 17, fontFamily: t.fonts.display, color: t.colors.text }}>₹</Text>
            <TextInput
              keyboardType="number-pad"
              placeholder="0"
              placeholderTextColor={t.colors.textFaint}
              value={rupees}
              onChangeText={d => setRupees(d.replace(/[^0-9]/g, ''))}
              style={{ flex: 1, fontSize: 17, fontFamily: t.fonts.display, color: t.colors.text, padding: 0 }}
            />
          </View>
        </View>

        <View>
          <Label>Quality</Label>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {QUALITY.map(q => {
              const on = quality === q;
              return (
                <Pressable key={q} onPress={() => setQuality(q)} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 20, paddingVertical: 8, paddingHorizontal: 13, backgroundColor: on ? t.colors.brand : t.colors.surface, borderWidth: on ? 0 : 1, borderColor: t.colors.border }}>
                  <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: on ? t.colors.onBrand : QUALITY_DOT[q] }} />
                  <Text style={{ fontSize: 13, fontFamily: on ? t.fonts.bodyBold : t.fonts.bodySemiBold, color: on ? t.colors.onBrand : '#3E4E49' }}>{QUALITY_LABEL[q]}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View>
          <Label>Ready by</Label>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {READY.map(r => {
              const on = readyBy === r.key;
              return (
                <Pressable key={r.key} onPress={() => setReadyBy(r.key)} style={{ borderRadius: 11, paddingVertical: 11, paddingHorizontal: 15, backgroundColor: on ? t.colors.brandDark : t.colors.surface, borderWidth: on ? 0 : 1, borderColor: t.colors.border }}>
                  <Text style={{ fontSize: 12.5, fontFamily: on ? t.fonts.bodyBold : t.fonts.bodySemiBold, color: on ? t.colors.onBrand : t.colors.textMuted }}>{r.label}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View>
          <Label>Photo — optional</Label>
          <PhotoPicker uri={photo} onPicked={setPhoto} />
        </View>
      </ScrollView>

      <View style={{ paddingTop: 12, paddingHorizontal: 16, paddingBottom: Math.max(insets.bottom, 14), backgroundColor: t.colors.surface, borderTopWidth: 1, borderTopColor: t.colors.border }}>
        <Pressable onPress={submit} disabled={!valid || busy} style={{ backgroundColor: t.colors.brandDark, borderRadius: 15, paddingVertical: 16, alignItems: 'center', opacity: !valid || busy ? 0.5 : 1 }}>
          <Text style={{ fontSize: 16.5, fontFamily: t.fonts.display, color: t.colors.onBrand }}>Add to catalog</Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}
