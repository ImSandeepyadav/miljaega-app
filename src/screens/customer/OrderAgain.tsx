/**
 * A19b — Order again (direct). Reorder from ONE saved shop, no broadcast:
 * item + quantity + optional note → normal pay/track flow.
 */
import React, { useEffect, useState } from 'react';
import { View, ScrollView, Pressable, TextInput } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import { Text, Icon, ScreenHeader, TextField } from '../../components';
import { useTheme } from '../../theme';
import { api } from '../../api';
import { formatMoney } from '../../utils/format';
import type { ShopDoc } from '../../api/types';
import type { CustomerStackParamList } from '../../navigation/types';

const UNIT = 27800; // nominal est. per unit (paise) — matches the mock order-again price

export function OrderAgainScreen({ route }: { route: RouteProp<CustomerStackParamList, 'OrderAgain'> }) {
  const t = useTheme();
  const nav = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const { shopId } = route.params;
  const [shop, setShop] = useState<ShopDoc | null>(null);
  const [item, setItem] = useState('');
  const [qty, setQty] = useState(1);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.getShop(shopId).then(setShop);
  }, [shopId]);

  const submit = async () => {
    if (!item.trim() || busy) return;
    setBusy(true);
    const { requestId, replyId } = await api.orderAgain(shopId, item.trim(), qty, note.trim() || undefined);
    nav.replace('Pay', { requestId, replyId });
  };

  const Label = ({ children }: { children: React.ReactNode }) => (
    <Text style={{ fontSize: 11, fontFamily: t.fonts.bodyBold, letterSpacing: 0.8, color: '#7A8B86', marginBottom: 7, textTransform: 'uppercase' }}>
      {children}
    </Text>
  );

  return (
    <View style={{ flex: 1, backgroundColor: t.colors.bg }}>
      <ScreenHeader title={`Order from ${shop?.name ?? 'shop'}`} onBack={() => nav.goBack()} />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 24 }} keyboardShouldPersistTaps="handled">
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 11,
            backgroundColor: t.colors.brandSoft,
            borderWidth: 1,
            borderColor: '#CDE7E0',
            borderRadius: 14,
            padding: 12,
          }}>
          <Icon name="bolt" size={18} color={t.colors.brandDark} strokeWidth={2} />
          <Text style={{ flex: 1, fontSize: 12.5, lineHeight: 17, color: t.colors.brandDark }}>
            Goes <Text style={{ fontFamily: t.fonts.bodyBold, color: t.colors.brandDark }}>directly to this shop</Text> — no broadcast. Faster for repeat buys.
          </Text>
        </View>

        <View>
          <Label>Item</Label>
          <TextField value={item} onChangeText={setItem} placeholder="What do you need?" />
        </View>

        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}>
            <Label>Quantity</Label>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                backgroundColor: t.colors.surface,
                borderWidth: 1,
                borderColor: t.colors.borderStrong,
                borderRadius: 13,
                paddingVertical: 8,
                paddingHorizontal: 14,
                height: 52,
              }}>
              <Text style={{ fontSize: 15, fontFamily: t.fonts.bodyBold, color: t.colors.text }}>{qty}</Text>
              <View style={{ flexDirection: 'row', gap: 6 }}>
                <Pressable
                  onPress={() => setQty(q => Math.max(1, q - 1))}
                  style={{ width: 28, height: 28, borderRadius: 7, backgroundColor: t.colors.surfaceAlt, alignItems: 'center', justifyContent: 'center' }}>
                  <Text style={{ fontSize: 18, fontFamily: t.fonts.bodyBold, color: t.colors.textMuted }}>−</Text>
                </Pressable>
                <Pressable
                  onPress={() => setQty(q => q + 1)}
                  style={{ width: 28, height: 28, borderRadius: 7, backgroundColor: t.colors.brandSoft, alignItems: 'center', justifyContent: 'center' }}>
                  <Text style={{ fontSize: 18, fontFamily: t.fonts.bodyBold, color: t.colors.brand }}>+</Text>
                </Pressable>
              </View>
            </View>
          </View>
        </View>

        <View>
          <Label>Note — optional</Label>
          <View style={{ backgroundColor: t.colors.surface, borderWidth: 1, borderColor: t.colors.borderStrong, borderRadius: 13, padding: 13, minHeight: 60 }}>
            <TextInput
              value={note}
              onChangeText={setNote}
              placeholder="Anything specific?"
              placeholderTextColor={t.colors.textFaint}
              multiline
              style={[t.type.body, { color: t.colors.text, padding: 0, textAlignVertical: 'top' }]}
            />
          </View>
        </View>

        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            backgroundColor: t.colors.surface,
            borderWidth: 1,
            borderColor: t.colors.border,
            borderRadius: 14,
            padding: 14,
          }}>
          <Text style={{ fontSize: 14, color: t.colors.textMuted }}>Est. total</Text>
          <Text style={{ fontFamily: t.fonts.displayBold, fontSize: 20, color: t.colors.text }}>{formatMoney(UNIT * qty)}</Text>
        </View>
      </ScrollView>

      <View style={{ paddingTop: 12, paddingHorizontal: 16, paddingBottom: insets.bottom + 14, backgroundColor: t.colors.surface, borderTopWidth: 1, borderTopColor: t.colors.border }}>
        <Pressable
          onPress={submit}
          disabled={!item.trim() || busy}
          style={{ backgroundColor: t.colors.brand, borderRadius: 15, paddingVertical: 16, alignItems: 'center', opacity: !item.trim() || busy ? 0.5 : 1 }}>
          <Text style={{ fontSize: 16.5, fontFamily: t.fonts.display, color: t.colors.onBrand }}>Send & pay</Text>
        </Pressable>
      </View>
    </View>
  );
}
