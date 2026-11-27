/**
 * A5 — Compare replies. Live ⚡replies rendered as offer cards, in-stock first then
 * amber "can arrange". A fair-price band (getPriceBand) marks reasonable offers.
 * Choosing a reply goes to payment (A7). Commission is never shown.
 */
import React, { useEffect, useMemo, useState } from 'react';
import { View, ScrollView, Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, type NavigationProp, type RouteProp } from '@react-navigation/native';
import { Text, Icon, Loading, EmptyState } from '../../components';
import { useTheme, type Theme } from '../../theme';
import { api } from '../../api';
import { formatBand, formatMoney, formatKm, formatReadyBy, timeAgo } from '../../utils/format';
import type { CategoryDoc, PriceBand, QualityLabel, ReplyDoc, RequestDoc } from '../../api/types';
import type { CustomerStackParamList } from '../../navigation/types';

type Nav = NavigationProp<CustomerStackParamList>;
type SortMode = 'best' | 'price' | 'distance';

const QUALITY_TEXT: Record<QualityLabel, string> = {
  genuine: 'Genuine',
  oem: 'OEM',
  aftermarket: 'Aftermarket',
  local: 'Local',
};

// ── Inline offer card (design A5) — bespoke, does not use shared OfferCard ──
function ReplyCard({
  t,
  reply,
  arrange,
  filled,
  lowest,
  onSelect,
  onViewShop,
  onAsk,
}: {
  t: Theme;
  reply: ReplyDoc;
  arrange: boolean;
  filled: boolean;
  lowest: boolean;
  onSelect: () => void;
  onViewShop: () => void;
  onAsk: () => void;
}) {
  const quality = reply.qualityLabel ? QUALITY_TEXT[reply.qualityLabel] : null;
  const dotColor =
    reply.qualityLabel === 'aftermarket' || reply.qualityLabel === 'local' ? '#7C8B86' : t.colors.brand;
  const initial = (reply.shopName || '?').slice(0, 1).toUpperCase();
  const ready = formatReadyBy(reply.readyBy);

  return (
    <View
      style={[
        {
          backgroundColor: t.colors.surface,
          borderWidth: 1,
          borderColor: t.colors.border,
          borderRadius: 18,
          padding: 15,
          gap: 12,
        },
        arrange && {
          backgroundColor: '#FFFBF3',
          borderWidth: 1.5,
          borderColor: '#ECC878',
          shadowColor: t.colors.warning,
          shadowOpacity: 0.18,
          shadowRadius: 20,
          shadowOffset: { width: 0, height: 10 },
          elevation: 4,
        },
      ]}>
      {arrange ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
          <Icon name="bolt" size={15} color={t.colors.warning} fill />
          <Text
            style={{ flex: 1, fontSize: 12, fontFamily: t.fonts.bodyBold, color: '#B0771A', lineHeight: 16 }}>
            Not in stock nearby — this shop will source it
          </Text>
        </View>
      ) : null}

      {/* Header row: avatar + shop + stock pill */}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
        <Pressable onPress={onViewShop} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
          <View
            style={{
              width: 38,
              height: 38,
              borderRadius: 11,
              backgroundColor: arrange ? '#F6E6C4' : t.colors.brandSoft,
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            <Text style={{ fontFamily: t.fonts.displayBold, fontSize: 16, color: arrange ? '#B0771A' : t.colors.brand }}>
              {initial}
            </Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 15, fontFamily: t.fonts.bodyBold, color: t.colors.text }} numberOfLines={1}>
              {reply.shopName}
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 }}>
              <Text style={{ fontSize: 12, fontFamily: t.fonts.bodyBold, color: t.colors.warning }}>
                ★ {reply.shopRating.toFixed(1)}
              </Text>
              <Text style={{ fontSize: 12, color: t.colors.textMuted }}>· {formatKm(reply.shopDistanceKm)}</Text>
            </View>
          </View>
        </Pressable>
        <View
          style={{
            paddingHorizontal: 9,
            paddingVertical: 5,
            borderRadius: 8,
            backgroundColor: arrange ? t.colors.warning : t.colors.successSoft,
          }}>
          <Text
            style={{
              fontSize: 11.5,
              fontFamily: t.fonts.bodyBold,
              color: arrange ? t.colors.onBrand : t.colors.success,
            }}>
            {arrange ? 'Can arrange' : 'In stock'}
          </Text>
        </View>
      </View>

      {/* Footer row: quality + price (left), Select (right) */}
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 10 }}>
        <View style={{ flex: 1 }}>
          {quality ? (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 5,
                alignSelf: 'flex-start',
                backgroundColor: arrange ? t.colors.surface : '#F1F5F4',
                borderWidth: 1,
                borderColor: arrange ? '#ECC878' : '#E2EAE7',
                paddingHorizontal: 8,
                paddingVertical: 3,
                borderRadius: 6,
                marginBottom: 6,
              }}>
              <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: dotColor }} />
              <Text style={{ fontSize: 11, fontFamily: t.fonts.bodyBold, color: '#3E4E49' }}>{quality}</Text>
            </View>
          ) : null}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Text style={{ fontFamily: t.fonts.displayBold, fontSize: 24, letterSpacing: -0.3, color: t.colors.text }}>
              {formatMoney(reply.price)}
            </Text>
            {lowest ? (
              <View style={{ backgroundColor: t.colors.successSoft, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 }}>
                <Text style={{ fontSize: 10.5, fontFamily: t.fonts.bodyBold, color: t.colors.success }}>Lowest</Text>
              </View>
            ) : null}
          </View>
          <Text
            style={{
              fontSize: 12.5,
              marginTop: 2,
              fontFamily: arrange ? t.fonts.bodySemiBold : t.fonts.body,
              color: arrange ? '#B0771A' : t.colors.textMuted,
            }}>
            {arrange ? ready || 'Can arrange' : ready || 'Ready now · pickup'}
          </Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Pressable
            onPress={onAsk}
            style={{ width: 44, height: 40, borderRadius: 12, borderWidth: 1.5, borderColor: t.colors.border, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="send" size={16} color={t.colors.brand} strokeWidth={2} />
          </Pressable>
          <Pressable
            onPress={onSelect}
            style={{
              paddingHorizontal: 20,
              paddingVertical: 10,
              borderRadius: 12,
              backgroundColor: arrange ? t.colors.warning : filled ? t.colors.brand : t.colors.surface,
              borderWidth: !arrange && !filled ? 1.5 : 0,
              borderColor: t.colors.brand,
            }}>
            <Text
              style={{
                fontSize: 14,
                fontFamily: t.fonts.bodyBold,
                color: arrange ? t.colors.onBrand : filled ? t.colors.onBrand : t.colors.brand,
              }}>
              Select
            </Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

export function CompareScreen({ route }: { route: RouteProp<CustomerStackParamList, 'Compare'> }) {
  const t = useTheme();
  const nav = useNavigation<Nav>();
  const insets = useSafeAreaInsets();
  const { requestId } = route.params;
  const [request, setRequest] = useState<RequestDoc | null>(null);
  const [replies, setReplies] = useState<ReplyDoc[]>([]);
  const [band, setBand] = useState<PriceBand | null>(null);
  const [categories, setCategories] = useState<CategoryDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [sortMode, setSortMode] = useState<SortMode>('best');

  useEffect(() => { api.listCategories().then(setCategories); }, []);
  useEffect(() => api.streamReplies(requestId, r => { setReplies(r); setLoading(false); }), [requestId]);
  useEffect(() => {
    api.getRequest(requestId).then(async r => {
      setRequest(r);
      if (r?.priceBand) setBand(r.priceBand);
      else if (r) setBand(await api.getPriceBand(r.categoryId, r.item));
    });
  }, [requestId]);

  const sorted = useMemo(() => {
    const usable = replies.filter(r => r.type !== 'no');
    const rank = (r: ReplyDoc) => (r.type === 'available' ? 0 : 1);
    return [...usable].sort((a, b) => rank(a) - rank(b) || (a.price ?? 1e12) - (b.price ?? 1e12));
  }, [replies]);

  // Presentation-only reordering for the design's sort tabs (best = existing logic).
  const displayed = useMemo(() => {
    if (sortMode === 'price') return [...sorted].sort((a, b) => (a.price ?? 1e12) - (b.price ?? 1e12));
    if (sortMode === 'distance') return [...sorted].sort((a, b) => a.shopDistanceKm - b.shopDistanceKm);
    return sorted;
  }, [sorted, sortMode]);

  const available = displayed.filter(r => r.type === 'available');
  const arrangeable = displayed.filter(r => r.type === 'can_arrange');
  const noStock = replies.filter(r => r.type === 'no');

  const lowestPrice = available.reduce<number>((m, r) => (r.price != null && r.price < m ? r.price : m), Infinity);

  const hasBand = band?.min != null && band?.max != null;
  const repliedCount = replies.length;
  const stillLooking = request ? Math.max(0, request.shopsNotified - repliedCount) : 0;

  const select = (reply: ReplyDoc) => nav.navigate('Pay', { requestId, replyId: reply.id });
  const viewShop = (reply: ReplyDoc) => nav.navigate('ShopProfile', { shopId: reply.shopId });
  const ask = (reply: ReplyDoc) => nav.navigate('ChatWithShop', { replyId: reply.id });

  const tabs: { key: SortMode; label: string }[] = [
    { key: 'best', label: 'Best match' },
    { key: 'price', label: 'Price' },
    { key: 'distance', label: 'Distance' },
  ];

  return (
    <View style={{ flex: 1, backgroundColor: t.colors.bg }}>
      {/* Header */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 13,
          paddingTop: insets.top + 12,
          paddingBottom: 14,
          paddingHorizontal: 16,
          backgroundColor: t.colors.surface,
          borderBottomWidth: 1,
          borderBottomColor: t.colors.border,
        }}>
        <Pressable onPress={() => nav.goBack()} hitSlop={8}>
          <Icon name="chevron-left" size={22} color={t.colors.text} strokeWidth={2.2} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 16.5, fontFamily: t.fonts.displayBold, color: t.colors.text }} numberOfLines={1}>
            {request?.item ?? 'Compare replies'}
          </Text>
          {request ? (
            <Text style={{ fontSize: 12, color: t.colors.textFaint, marginTop: 1 }} numberOfLines={1}>
              {[
                request.vehicle.make ? `${request.vehicle.make} ${request.vehicle.model}`.trim() : categories.find(c => c.id === request.categoryId)?.name,
                `sent ${timeAgo(request.createdAt)}`,
              ]
                .filter(Boolean)
                .join(' · ')}
            </Text>
          ) : null}
        </View>
      </View>

      {/* Live reply status strip */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 9,
          paddingHorizontal: 16,
          paddingVertical: 12,
          backgroundColor: '#EDF7F3',
          borderBottomWidth: 1,
          borderBottomColor: '#DCEBE6',
        }}>
        <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: '#22A366' }} />
        <Text style={{ fontSize: 13.5, fontFamily: t.fonts.bodyBold, color: t.colors.text }}>
          {repliedCount} shop{repliedCount === 1 ? '' : 's'} replied
        </Text>
        {stillLooking > 0 ? (
          <Text style={{ fontSize: 13.5, color: '#7A8B86' }}>· {stillLooking} still looking</Text>
        ) : null}
      </View>

      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 14, paddingBottom: 24, gap: 12 }}>
        {/* Sort tabs */}
        <View style={{ flexDirection: 'row', gap: 7 }}>
          {tabs.map(tab => {
            const active = sortMode === tab.key;
            return (
              <Pressable
                key={tab.key}
                onPress={() => setSortMode(tab.key)}
                style={{
                  flex: 1,
                  paddingVertical: 8,
                  borderRadius: 10,
                  alignItems: 'center',
                  backgroundColor: active ? t.colors.text : t.colors.surface,
                  borderWidth: active ? 0 : 1,
                  borderColor: t.colors.border,
                }}>
                <Text
                  style={{
                    fontSize: 12.5,
                    fontFamily: active ? t.fonts.bodyBold : t.fonts.bodySemiBold,
                    color: active ? t.colors.onBrand : t.colors.textMuted,
                  }}>
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Fair-price band hint */}
        {hasBand ? (
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 9,
              backgroundColor: t.colors.surface,
              borderWidth: 1,
              borderStyle: 'dashed',
              borderColor: '#CDE7E0',
              borderRadius: 12,
              paddingHorizontal: 13,
              paddingVertical: 10,
            }}>
            <Icon name="trending-up" size={16} color={t.colors.brand} strokeWidth={2} />
            <Text style={{ flex: 1, fontSize: 12.5, color: t.colors.textMuted }}>
              Typical price for this item{' '}
              <Text style={{ fontSize: 12.5, fontFamily: t.fonts.bodyBold, color: t.colors.brand }}>
                {formatBand(band?.min, band?.max)}
              </Text>
            </Text>
          </View>
        ) : null}

        {loading ? (
          <Loading label="Loading replies…" />
        ) : displayed.length === 0 ? (
          <EmptyState glyph="📭" title="No replies yet" message="Hang tight — shops are still responding." />
        ) : (
          <>
            {available.map((reply, i) => (
              <ReplyCard
                key={reply.id}
                t={t}
                reply={reply}
                arrange={false}
                filled={i === 0}
                lowest={available.length > 1 && reply.price != null && reply.price === lowestPrice}
                onSelect={() => select(reply)}
                onViewShop={() => viewShop(reply)}
                onAsk={() => ask(reply)}
              />
            ))}

            {arrangeable.length > 0 ? (
              <Text
                style={{
                  fontSize: 11,
                  fontFamily: t.fonts.bodyBold,
                  letterSpacing: 0.9,
                  color: '#B08322',
                  marginTop: 4,
                  marginHorizontal: 2,
                }}>
                SOURCED FOR YOU
              </Text>
            ) : null}
            {arrangeable.map(reply => (
              <ReplyCard
                key={reply.id}
                t={t}
                reply={reply}
                arrange
                filled
                lowest={false}
                onSelect={() => select(reply)}
                onViewShop={() => viewShop(reply)}
                onAsk={() => ask(reply)}
              />
            ))}

            {/* Shops that don't stock this part */}
            {noStock.map(reply => (
              <View
                key={reply.id}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 4, paddingVertical: 2, opacity: 0.75 }}>
                <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: '#B7C2BE' }} />
                <Text style={{ fontSize: 13, color: '#8A9995' }}>
                  <Text style={{ fontSize: 13, fontFamily: t.fonts.bodyBold, color: '#6D7A76' }}>{reply.shopName}</Text>{' '}
                  doesn't have this item
                </Text>
              </View>
            ))}
          </>
        )}
      </ScrollView>
    </View>
  );
}
