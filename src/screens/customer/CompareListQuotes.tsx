/**
 * A5b — Compare list quotes. Multi-item request: each shop card shows a per-item
 * breakdown (✓ available + price / ✗ not available), a "fills X of Y" badge, an
 * amber "can source the missing ones" note, and the shop total. Select → pay.
 */
import React, { useEffect, useMemo, useState } from 'react';
import { View, ScrollView, Pressable } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import { Text, Icon, ScreenHeader, Loading } from '../../components';
import { useTheme } from '../../theme';
import { api } from '../../api';
import { formatMoney, formatKm } from '../../utils/format';
import type { ReplyDoc, RequestDoc } from '../../api/types';
import type { CustomerStackParamList } from '../../navigation/types';

type Sort = 'best' | 'price' | 'distance';
const SORTS: { key: Sort; label: string }[] = [
  { key: 'best', label: 'Best match' },
  { key: 'price', label: 'Price' },
  { key: 'distance', label: 'Distance' },
];

export function CompareListQuotesScreen({ route }: { route: RouteProp<CustomerStackParamList, 'CompareListQuotes'> }) {
  const t = useTheme();
  const nav = useNavigation<any>();
  const { requestId } = route.params;
  const [request, setRequest] = useState<RequestDoc | null>(null);
  const [replies, setReplies] = useState<ReplyDoc[]>([]);
  const [sort, setSort] = useState<Sort>('best');

  useEffect(() => {
    api.getRequest(requestId).then(setRequest);
  }, [requestId]);
  useEffect(() => api.streamReplies(requestId, setReplies), [requestId]);

  const quotes = useMemo(() => {
    const list = replies.filter(r => r.lineItems && r.lineItems.length);
    const sorted = [...list];
    if (sort === 'price') sorted.sort((a, b) => (a.price ?? 0) - (b.price ?? 0));
    else if (sort === 'distance') sorted.sort((a, b) => a.shopDistanceKm - b.shopDistanceKm);
    else sorted.sort((a, b) => (b.fillsCount ?? 0) - (a.fillsCount ?? 0) || (a.price ?? 0) - (b.price ?? 0));
    return sorted;
  }, [replies, sort]);

  const total = request?.items?.length ?? 0;

  return (
    <View style={{ flex: 1, backgroundColor: t.colors.bg }}>
      <ScreenHeader
        title={request?.item ?? 'Compare quotes'}
        subtitle={`${quotes.length} ${quotes.length === 1 ? 'shop' : 'shops'} replied`}
        onBack={() => nav.goBack()}
      />

      <View style={{ flexDirection: 'row', gap: 7, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 4 }}>
        {SORTS.map(sc => {
          const active = sc.key === sort;
          return (
            <Pressable
              key={sc.key}
              onPress={() => setSort(sc.key)}
              style={{
                flex: 1,
                alignItems: 'center',
                paddingVertical: 8,
                borderRadius: 10,
                backgroundColor: active ? t.colors.text : t.colors.surface,
                borderWidth: active ? 0 : 1,
                borderColor: t.colors.border,
              }}>
              <Text style={{ fontSize: 12.5, fontFamily: t.fonts.bodySemiBold, color: active ? t.colors.onDark : t.colors.textMuted }}>
                {sc.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {!request ? (
        <Loading />
      ) : (
        <ScrollView contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 24 }}>
          {quotes.map((r, i) => {
            const fills = r.fillsCount ?? 0;
            const complete = fills >= total && total > 0;
            const missing = r.lineItems?.some(l => !l.available);
            return (
              <View
                key={r.id}
                style={{
                  backgroundColor: t.colors.surface,
                  borderWidth: 1,
                  borderColor: t.colors.border,
                  borderRadius: 18,
                  padding: 15,
                  gap: 11,
                  ...t.elevation.card,
                }}>
                {/* shop row */}
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <View style={{ width: 38, height: 38, borderRadius: 11, backgroundColor: t.colors.brandSoft, alignItems: 'center', justifyContent: 'center' }}>
                      <Text style={{ fontFamily: t.fonts.displayBold, fontSize: 16, color: t.colors.brand }}>{r.shopName.charAt(0)}</Text>
                    </View>
                    <View>
                      <Text style={{ fontSize: 15, fontFamily: t.fonts.bodyBold, color: t.colors.text }}>{r.shopName}</Text>
                      <Text style={{ fontSize: 12, color: t.colors.textMuted }}>
                        <Text style={{ color: t.colors.warning, fontFamily: t.fonts.bodyBold }}>★ {r.shopRating.toFixed(1)}</Text>
                        {`  ·  ${formatKm(r.shopDistanceKm)}`}
                      </Text>
                    </View>
                  </View>
                  <View
                    style={{
                      backgroundColor: complete ? t.colors.successSoft : t.colors.warningSoft,
                      borderRadius: 8,
                      paddingVertical: 5,
                      paddingHorizontal: 9,
                    }}>
                    <Text style={{ fontSize: 11, fontFamily: t.fonts.bodyBold, color: complete ? t.colors.success : t.colors.warning }}>
                      Fills {fills} of {total}
                    </Text>
                  </View>
                </View>

                {/* line items */}
                <View style={{ backgroundColor: t.colors.surfaceAlt, borderRadius: 11, padding: 11, gap: 7 }}>
                  {r.lineItems!.map(li => (
                    <View key={li.itemName} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 }}>
                        <Icon
                          name={li.available ? 'check-sm' : 'close'}
                          size={14}
                          color={li.available ? t.colors.success : t.colors.danger}
                          strokeWidth={3}
                        />
                        <Text style={{ fontSize: 13, color: li.available ? t.colors.text : t.colors.danger }} numberOfLines={1}>
                          {li.itemName}
                        </Text>
                      </View>
                      <Text style={{ fontSize: 13, fontFamily: t.fonts.bodySemiBold, color: li.available ? t.colors.text : t.colors.danger }}>
                        {li.available ? formatMoney(li.price) : 'not available'}
                      </Text>
                    </View>
                  ))}
                </View>

                {/* can-source note */}
                {missing ? (
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 8,
                      backgroundColor: t.colors.warningSoft,
                      borderWidth: 1,
                      borderColor: '#ECC878',
                      borderRadius: 10,
                      paddingVertical: 9,
                      paddingHorizontal: 11,
                    }}>
                    <Icon name="bolt" size={15} color={t.colors.warning} fill strokeWidth={0} />
                    <Text style={{ flex: 1, fontSize: 12, fontFamily: t.fonts.bodySemiBold, color: t.colors.warning }}>
                      {r.note ?? 'Can source the missing ones soon'}
                    </Text>
                  </View>
                ) : null}

                {/* total + select */}
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                  <View>
                    <Text style={{ fontFamily: t.fonts.displayBold, fontSize: 22, color: t.colors.text }}>{formatMoney(r.price)}</Text>
                    <Text style={{ fontSize: 12, color: t.colors.textMuted }}>{complete ? `all ${total} · pickup` : `${fills} of ${total} · pickup`}</Text>
                  </View>
                  <Pressable
                    onPress={() => nav.navigate('Pay', { requestId, replyId: r.id })}
                    style={{
                      borderRadius: 12,
                      paddingVertical: i === 0 ? 10 : 8.5,
                      paddingHorizontal: 20,
                      backgroundColor: i === 0 ? t.colors.brand : t.colors.surface,
                      borderWidth: i === 0 ? 0 : 1.5,
                      borderColor: t.colors.brand,
                    }}>
                    <Text style={{ fontSize: 14, fontFamily: t.fonts.bodyBold, color: i === 0 ? t.colors.onBrand : t.colors.brand }}>Select</Text>
                  </Pressable>
                </View>
              </View>
            );
          })}
        </ScrollView>
      )}
    </View>
  );
}
