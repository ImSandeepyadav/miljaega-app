/**
 * B3 — Reply to a request. submitReply with type, price, quality, readyBy. Shows
 * the shop-side payout ("you'll receive ₹X after 6%") — the shop DOES see the fee.
 */
import React, { useEffect, useMemo, useState } from 'react';
import {
  View, ScrollView, Pressable, Image, TextInput, ActivityIndicator,
  KeyboardAvoidingView, Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, type NavigationProp, type RouteProp } from '@react-navigation/native';
import { Text, Icon } from '../../components';
import { useTheme } from '../../theme';
import { useShop } from '../../store/shop';
import { api } from '../../api';
import { DEFAULTS } from '../../config';
import { formatMoney, formatVehicle } from '../../utils/format';
import type { QualityLabel, ReplyType, RequestDoc } from '../../api/types';
import type { ShopStackParamList } from '../../navigation/types';

type Nav = NavigationProp<ShopStackParamList>;

const TYPES: { key: ReplyType; label: string }[] = [
  { key: 'available', label: 'In stock' },
  { key: 'can_arrange', label: 'Can arrange' },
  { key: 'no', label: "Can't help" },
];
const QUALITY: QualityLabel[] = ['genuine', 'oem', 'aftermarket', 'local'];
const QUALITY_LABEL: Record<QualityLabel, string> = {
  genuine: 'Genuine', oem: 'OEM', aftermarket: 'Aftermarket', local: 'Local',
};
const QUALITY_DOT: Record<QualityLabel, string> = {
  genuine: '#0F7B6C', oem: '#3B7DD8', aftermarket: '#7C8B86', local: '#E0A32B',
};
const READY: { key: string; label: string }[] = [
  { key: 'today', label: 'Today' },
  { key: '2_days', label: '2 days' },
  { key: '3_4_days', label: '3–4' },
];

export function ReplyScreen({ route }: { route: RouteProp<ShopStackParamList, 'Reply'> }) {
  const t = useTheme();
  const nav = useNavigation<Nav>();
  const insets = useSafeAreaInsets();
  const { shop } = useShop();
  const { requestId } = route.params;
  const [request, setRequest] = useState<RequestDoc | null>(null);
  const [type, setType] = useState<ReplyType>('available');
  const [rupees, setRupees] = useState('');
  const [quality, setQuality] = useState<QualityLabel>('genuine');
  const [readyBy, setReadyBy] = useState('today');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [rxSeen, setRxSeen] = useState(false);

  useEffect(() => {
    api.getRequest(requestId).then(setRequest);
  }, [requestId]);

  const priced = type !== 'no';
  const paise = Math.round((Number(rupees) || 0) * 100);
  const payout = useMemo(() => paise - Math.round((paise * DEFAULTS.platformFeePct) / 100), [paise]);

  const needsRx = request?.categoryId === 'pharmacy' && !!request?.prescriptionUrl;

  const submit = async () => {
    if (needsRx && !rxSeen) {
      setError('Confirm you have seen the prescription first.');
      return;
    }
    if (priced && paise <= 0) {
      setError('Enter a price.');
      return;
    }
    setBusy(true);
    setError(undefined);
    try {
      await api.submitReply({
        requestId,
        type,
        ...(priced ? { price: paise, qualityLabel: quality, readyBy } : {}),
        ...(note.trim() ? { note: note.trim() } : {}),
      });
      nav.goBack();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not send your reply.');
    } finally {
      setBusy(false);
    }
  };

  // Shared label used above each form section
  const sectionLabel = (label: string, hint?: string) => (
    <Text
      style={{
        fontSize: 11,
        fontFamily: t.fonts.bodyBold,
        letterSpacing: 0.9,
        textTransform: 'uppercase',
        color: '#7A8B86',
        marginBottom: 8,
      }}>
      {label}
      {hint ? (
        <Text style={{ color: '#AEBAB5', fontFamily: t.fonts.bodyMedium, textTransform: 'none', letterSpacing: 0 }}>
          {`  — ${hint}`}
        </Text>
      ) : null}
    </Text>
  );

  if (!request) {
    return (
      <View style={{ flex: 1, backgroundColor: t.colors.bg, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={t.colors.brand} />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: t.colors.bg }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      {/* Header */}
      <View
        style={{
          paddingTop: insets.top,
          backgroundColor: t.colors.brandDark,
        }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 13, paddingHorizontal: 16, paddingVertical: 15 }}>
          <Pressable onPress={() => nav.goBack()} hitSlop={10}>
            <Icon name="chevron-left" size={22} color={t.colors.onBrand} strokeWidth={2.2} />
          </Pressable>
          <Text style={{ flex: 1, fontSize: 16.5, fontFamily: t.fonts.display, color: t.colors.onBrand }}>
            Reply to request
          </Text>
          <Pressable onPress={() => shop && nav.navigate('ChatWithCustomer', { shopId: shop.id })} hitSlop={10}>
            <Icon name="send" size={20} color={t.colors.onBrand} strokeWidth={2} />
          </Pressable>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: 24, gap: 16 }}
        keyboardShouldPersistTaps="handled">
        {/* Request summary card */}
        <View
          style={{
            backgroundColor: t.colors.surface,
            borderWidth: 1,
            borderColor: t.colors.border,
            borderRadius: 16,
            padding: 14,
            gap: 11,
          }}>
          <View style={{ flexDirection: 'row', gap: 13, alignItems: 'flex-start' }}>
            {request.photoUrl ? (
              <Image
                source={{ uri: request.photoUrl }}
                style={{ width: 60, height: 60, borderRadius: 12, backgroundColor: t.colors.surfaceAlt }}
              />
            ) : (
              <View
                style={{
                  width: 60,
                  height: 60,
                  borderRadius: 12,
                  backgroundColor: t.colors.surfaceAlt,
                  borderWidth: 1,
                  borderColor: t.colors.border,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                <Icon name="camera" size={20} color={t.colors.textFaint} strokeWidth={2} />
              </View>
            )}
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 16, fontFamily: t.fonts.display, color: t.colors.text }}>
                {request.item}
              </Text>
              <Text style={{ fontSize: 13, color: t.colors.textMuted, marginTop: 1 }}>
                {formatVehicle(request.vehicle)}
              </Text>
            </View>
          </View>

          {request.note ? (
            <View style={{ backgroundColor: '#F5F8F7', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10 }}>
              <Text style={{ fontSize: 13, color: '#3E4E49', lineHeight: 18 }}>{`“${request.note}”`}</Text>
            </View>
          ) : null}

          <View style={{ flexDirection: 'row', gap: 14 }}>
            <Text style={{ fontSize: 12, color: '#7A8B86' }}>{request.area}</Text>
            <Text style={{ fontSize: 12, color: '#7A8B86' }}>
              {`${request.shopsNotified} shops also asked`}
            </Text>
          </View>
        </View>

        {/* Pharmacy — customer's prescription (must be seen before replying) */}
        {needsRx ? (
          <View style={{ backgroundColor: t.colors.surface, borderWidth: 1, borderColor: t.colors.border, borderRadius: 16, padding: 14, gap: 12 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Icon name="file" size={18} color={t.colors.brandDark} strokeWidth={2} />
              <Text style={{ fontSize: 14, fontFamily: t.fonts.bodyBold, color: t.colors.text }}>Prescription</Text>
              <View style={{ marginLeft: 'auto', backgroundColor: t.colors.warningSoft, borderRadius: 7, paddingVertical: 4, paddingHorizontal: 9 }}>
                <Text style={{ fontSize: 11, fontFamily: t.fonts.bodyBold, color: '#B0771A' }}>Required</Text>
              </View>
            </View>
            <Image source={{ uri: request.prescriptionUrl }} style={{ width: '100%', height: 160, borderRadius: 12, backgroundColor: t.colors.surfaceAlt }} resizeMode="cover" />
            <Pressable
              onPress={() => setRxSeen(v => !v)}
              style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: rxSeen ? t.colors.successSoft : t.colors.brandSoft, borderRadius: 12, paddingVertical: 12 }}>
              <Icon name={rxSeen ? 'check-circle' : 'circle'} size={17} color={rxSeen ? t.colors.success : t.colors.brandDark} strokeWidth={2} />
              <Text style={{ fontSize: 13.5, fontFamily: t.fonts.bodyBold, color: rxSeen ? t.colors.success : t.colors.brandDark }}>
                {rxSeen ? 'Prescription seen' : 'Confirm prescription seen'}
              </Text>
            </Pressable>
          </View>
        ) : null}

        {/* Reply type — segmented */}
        <View>
          {sectionLabel('Your reply')}
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {TYPES.map(x => {
              const selected = type === x.key;
              return (
                <Pressable
                  key={x.key}
                  onPress={() => setType(x.key)}
                  style={{
                    flex: 1,
                    alignItems: 'center',
                    backgroundColor: selected ? t.colors.warning : t.colors.surface,
                    borderWidth: 1.5,
                    borderColor: selected ? t.colors.warning : t.colors.border,
                    borderRadius: 13,
                    paddingVertical: 12,
                    paddingHorizontal: 4,
                    ...(selected
                      ? {
                          shadowColor: t.colors.warning,
                          shadowOpacity: 0.3,
                          shadowRadius: 18,
                          shadowOffset: { width: 0, height: 8 },
                          elevation: 3,
                        }
                      : null),
                  }}>
                  <Text
                    style={{
                      fontSize: 13.5,
                      fontFamily: t.fonts.bodyBold,
                      color: selected ? t.colors.onBrand : t.colors.textMuted,
                    }}>
                    {x.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {priced ? (
          <>
            {/* Price + Ready by */}
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <View style={{ flex: 1 }}>
                {sectionLabel('Price')}
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 4,
                    backgroundColor: t.colors.surface,
                    borderWidth: 1,
                    borderColor: t.colors.border,
                    borderRadius: 13,
                    paddingHorizontal: 14,
                    paddingVertical: 11,
                  }}>
                  <Text style={{ fontSize: 17, fontFamily: t.fonts.display, color: t.colors.text }}>₹</Text>
                  <TextInput
                    keyboardType="number-pad"
                    placeholder="0"
                    placeholderTextColor={t.colors.textFaint}
                    value={rupees}
                    onChangeText={d => setRupees(d.replace(/[^0-9]/g, ''))}
                    style={{
                      flex: 1,
                      fontSize: 17,
                      fontFamily: t.fonts.display,
                      color: t.colors.text,
                      padding: 0,
                    }}
                  />
                </View>
              </View>

              <View style={{ flex: 1.4 }}>
                {sectionLabel('Ready by')}
                <View style={{ flexDirection: 'row', gap: 6 }}>
                  {READY.map(r => {
                    const selected = readyBy === r.key;
                    return (
                      <Pressable
                        key={r.key}
                        onPress={() => setReadyBy(r.key)}
                        style={{
                          backgroundColor: selected ? t.colors.brandDark : t.colors.surface,
                          borderWidth: selected ? 0 : 1,
                          borderColor: t.colors.border,
                          borderRadius: 11,
                          paddingVertical: 11,
                          paddingHorizontal: selected ? 12 : 10,
                        }}>
                        <Text
                          style={{
                            fontSize: 12.5,
                            fontFamily: selected ? t.fonts.bodyBold : t.fonts.bodySemiBold,
                            color: selected ? t.colors.onBrand : t.colors.textMuted,
                          }}>
                          {r.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            </View>

            {/* Quality label */}
            <View>
              {sectionLabel('Quality label', 'required')}
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {QUALITY.map(q => {
                  const selected = quality === q;
                  return (
                    <Pressable
                      key={q}
                      onPress={() => setQuality(q)}
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 6,
                        backgroundColor: selected ? t.colors.brand : t.colors.surface,
                        borderWidth: selected ? 0 : 1,
                        borderColor: t.colors.border,
                        borderRadius: 20,
                        paddingVertical: 8,
                        paddingHorizontal: 13,
                      }}>
                      <View
                        style={{
                          width: 7,
                          height: 7,
                          borderRadius: 3.5,
                          backgroundColor: selected ? t.colors.onBrand : QUALITY_DOT[q],
                        }}
                      />
                      <Text
                        style={{
                          fontSize: 13,
                          fontFamily: selected ? t.fonts.bodyBold : t.fonts.bodySemiBold,
                          color: selected ? t.colors.onBrand : '#3E4E49',
                        }}>
                        {QUALITY_LABEL[q]}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* Note (optional) */}
            <View>
              {sectionLabel('Note', 'optional')}
              <TextInput
                placeholder="Anything the customer should know"
                placeholderTextColor={t.colors.textFaint}
                value={note}
                onChangeText={setNote}
                multiline
                style={{
                  minHeight: 44,
                  backgroundColor: t.colors.surface,
                  borderWidth: 1,
                  borderColor: t.colors.border,
                  borderRadius: 13,
                  paddingHorizontal: 14,
                  paddingVertical: 12,
                  fontSize: 13.5,
                  fontFamily: t.fonts.body,
                  color: t.colors.text,
                  textAlignVertical: 'top',
                }}
              />
            </View>

            {/* Commission / payout bar */}
            {paise > 0 ? (
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 10,
                  backgroundColor: t.colors.brandSoft,
                  borderWidth: 1,
                  borderColor: '#CDE7E0',
                  borderRadius: 13,
                  paddingHorizontal: 14,
                  paddingVertical: 12,
                }}>
                <Icon name="rupee" size={18} color={t.colors.brandDark} strokeWidth={2} />
                <Text style={{ flex: 1, fontSize: 13, color: t.colors.brandDark, lineHeight: 18 }}>
                  {"You'll receive "}
                  <Text style={{ fontFamily: t.fonts.bodyBold, color: t.colors.brandDark }}>
                    {formatMoney(payout)}
                  </Text>
                  {` on this sale · MilJaega fee ${DEFAULTS.platformFeePct}%`}
                </Text>
              </View>
            ) : null}
          </>
        ) : (
          /* Optional note also available when not pricing */
          <View>
            {sectionLabel('Note', 'optional')}
            <TextInput
              placeholder="Anything the customer should know"
              placeholderTextColor={t.colors.textFaint}
              value={note}
              onChangeText={setNote}
              multiline
              style={{
                minHeight: 44,
                backgroundColor: t.colors.surface,
                borderWidth: 1,
                borderColor: t.colors.border,
                borderRadius: 13,
                paddingHorizontal: 14,
                paddingVertical: 12,
                fontSize: 13.5,
                fontFamily: t.fonts.body,
                color: t.colors.text,
                textAlignVertical: 'top',
              }}
            />
          </View>
        )}

        {error ? (
          <Text style={{ fontSize: 13, color: t.colors.danger }}>{error}</Text>
        ) : null}
      </ScrollView>

      {/* Sticky footer — Send reply */}
      <View
        style={{
          paddingHorizontal: 16,
          paddingTop: 12,
          paddingBottom: Math.max(insets.bottom, 14),
          backgroundColor: t.colors.surface,
          borderTopWidth: 1,
          borderTopColor: t.colors.border,
        }}>
        <Pressable
          onPress={submit}
          disabled={busy || (needsRx && !rxSeen)}
          style={{
            backgroundColor: t.colors.brandDark,
            borderRadius: 15,
            paddingVertical: 16,
            alignItems: 'center',
            justifyContent: 'center',
            opacity: busy || (needsRx && !rxSeen) ? 0.6 : 1,
            shadowColor: t.colors.brandDark,
            shadowOpacity: 0.3,
            shadowRadius: 24,
            shadowOffset: { width: 0, height: 10 },
            elevation: 4,
          }}>
          {busy ? (
            <ActivityIndicator color={t.colors.onBrand} />
          ) : (
            <Text style={{ fontSize: 16.5, fontFamily: t.fonts.display, color: t.colors.onBrand }}>
              Send reply
            </Text>
          )}
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}
