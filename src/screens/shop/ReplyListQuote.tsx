/**
 * B3b — Reply to a list request. Per requested item: Available + price / Not
 * available, with a running line-item total and the payout after the 6% fee.
 */
import React, { useEffect, useMemo, useState } from 'react';
import { View, ScrollView, Pressable, TextInput, KeyboardAvoidingView, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import { Text, Icon, ScreenHeader, Loading } from '../../components';
import { useTheme } from '../../theme';
import { api } from '../../api';
import { DEFAULTS } from '../../config';
import { formatMoney } from '../../utils/format';
import type { RequestDoc } from '../../api/types';
import type { ShopStackParamList } from '../../navigation/types';

type Row = { name: string; available: boolean; price: string };

export function ReplyListQuoteScreen({ route }: { route: RouteProp<ShopStackParamList, 'ReplyListQuote'> }) {
  const t = useTheme();
  const nav = useNavigation();
  const insets = useSafeAreaInsets();
  const { requestId } = route.params;
  const [request, setRequest] = useState<RequestDoc | null>(null);
  const [rows, setRows] = useState<Row[]>([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.getRequest(requestId).then(r => {
      setRequest(r);
      setRows((r?.items ?? []).map(it => ({ name: it.name, available: true, price: '' })));
    });
  }, [requestId]);

  const total = useMemo(
    () => rows.reduce((s, r) => (r.available ? s + Math.round((Number(r.price) || 0) * 100) : s), 0),
    [rows],
  );
  const payout = total - Math.round((total * DEFAULTS.platformFeePct) / 100);
  const fills = rows.filter(r => r.available).length;

  const setRow = (i: number, patch: Partial<Row>) =>
    setRows(prev => prev.map((r, j) => (j === i ? { ...r, ...patch } : r)));

  const submit = async () => {
    if (busy) return;
    setBusy(true);
    await api.submitListReply({
      requestId,
      lineItems: rows.map(r => ({
        itemName: r.name,
        available: r.available,
        price: r.available ? Math.round((Number(r.price) || 0) * 100) : undefined,
      })),
    });
    nav.goBack();
  };

  if (!request) {
    return (
      <View style={{ flex: 1, backgroundColor: t.colors.bg }}>
        <ScreenHeader title="Reply to list" onBack={() => nav.goBack()} dark />
        <Loading />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: t.colors.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScreenHeader title="Reply to list" subtitle={`${request.item} · ${rows.length} items`} onBack={() => nav.goBack()} dark />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 24 }} keyboardShouldPersistTaps="handled">
        {rows.map((r, i) => (
          <View key={r.name} style={{ backgroundColor: t.colors.surface, borderWidth: 1, borderColor: t.colors.border, borderRadius: 15, padding: 14, gap: 11 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
              <Text style={{ flex: 1, fontSize: 14.5, fontFamily: t.fonts.bodyBold, color: t.colors.text }}>{r.name}</Text>
              <View style={{ flexDirection: 'row', gap: 6 }}>
                <Pressable
                  onPress={() => setRow(i, { available: true })}
                  style={{ borderRadius: 9, paddingVertical: 6, paddingHorizontal: 11, backgroundColor: r.available ? t.colors.successSoft : t.colors.surfaceAlt, borderWidth: 1, borderColor: r.available ? t.colors.successSoft : t.colors.border }}>
                  <Text style={{ fontSize: 12, fontFamily: t.fonts.bodyBold, color: r.available ? t.colors.success : t.colors.textMuted }}>Available</Text>
                </Pressable>
                <Pressable
                  onPress={() => setRow(i, { available: false })}
                  style={{ borderRadius: 9, paddingVertical: 6, paddingHorizontal: 11, backgroundColor: !r.available ? t.colors.dangerSoft : t.colors.surfaceAlt, borderWidth: 1, borderColor: !r.available ? t.colors.dangerSoft : t.colors.border }}>
                  <Text style={{ fontSize: 12, fontFamily: t.fonts.bodyBold, color: !r.available ? t.colors.danger : t.colors.textMuted }}>No</Text>
                </Pressable>
              </View>
            </View>
            {r.available ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: t.colors.surfaceAlt, borderRadius: 11, paddingHorizontal: 13, paddingVertical: 10 }}>
                <Text style={{ fontSize: 16, fontFamily: t.fonts.display, color: t.colors.text }}>₹</Text>
                <TextInput
                  keyboardType="number-pad"
                  placeholder="0"
                  placeholderTextColor={t.colors.textFaint}
                  value={r.price}
                  onChangeText={d => setRow(i, { price: d.replace(/[^0-9]/g, '') })}
                  style={{ flex: 1, fontSize: 16, fontFamily: t.fonts.display, color: t.colors.text, padding: 0 }}
                />
              </View>
            ) : null}
          </View>
        ))}

        {/* payout bar */}
        <View style={{ backgroundColor: t.colors.brandSoft, borderWidth: 1, borderColor: '#CDE7E0', borderRadius: 13, padding: 14, gap: 6 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={{ fontSize: 13, color: t.colors.brandDark }}>Line total · fills {fills} of {rows.length}</Text>
            <Text style={{ fontSize: 13, fontFamily: t.fonts.bodyBold, color: t.colors.brandDark }}>{formatMoney(total)}</Text>
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={{ fontSize: 13, color: t.colors.brandDark }}>You'll receive · MilJaega fee {DEFAULTS.platformFeePct}%</Text>
            <Text style={{ fontSize: 15, fontFamily: t.fonts.displayBold, color: t.colors.brandDark }}>{formatMoney(payout)}</Text>
          </View>
        </View>
      </ScrollView>

      <View style={{ paddingTop: 12, paddingHorizontal: 16, paddingBottom: Math.max(insets.bottom, 14), backgroundColor: t.colors.surface, borderTopWidth: 1, borderTopColor: t.colors.border }}>
        <Pressable onPress={submit} disabled={busy || total <= 0} style={{ backgroundColor: t.colors.brandDark, borderRadius: 15, paddingVertical: 16, alignItems: 'center', flexDirection: 'row', justifyContent: 'center', gap: 8, opacity: busy || total <= 0 ? 0.5 : 1 }}>
          <Icon name="send" size={17} color={t.colors.onBrand} strokeWidth={2} />
          <Text style={{ fontSize: 16.5, fontFamily: t.fonts.display, color: t.colors.onBrand }}>Send reply</Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}
