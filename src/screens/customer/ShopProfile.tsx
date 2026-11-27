/**
 * A6 / A15 — Shop profile. getShopProfile → header (rating, trust badges, stats)
 * and recent reviews.
 */
import React, { useEffect, useState } from 'react';
import { View, ScrollView, Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Text, Icon, Loading, EmptyState } from '../../components';
import { useTheme } from '../../theme';
import { api } from '../../api';
import { timeAgo } from '../../utils/format';
import type { Badge, ReviewDoc, ShopProfileResult } from '../../api/types';
import type { CustomerStackParamList } from '../../navigation/types';

type Nav = NativeStackNavigationProp<CustomerStackParamList>;

const BADGE_STYLES: Record<Badge, { label: string; color: string; bg: string; check?: boolean }> = {
  verified: { label: 'Verified', color: '#167C4A', bg: '#E1F1E7', check: true },
  top_rated: { label: 'Top-rated', color: '#B0771A', bg: '#FBEFD8' },
  genuine_parts: { label: 'Genuine-parts', color: '#0F7B6C', bg: '#E7F3F0' },
};

const REVIEW_AVATAR_COLORS = ['#3B7DD8', '#E0A32B', '#0F7B6C', '#B04336'];

function Stars({ value }: { value: number }) {
  const t = useTheme();
  const filled = Math.max(0, Math.min(5, Math.round(value)));
  return (
    <Text style={{ color: '#E0A32B', fontSize: 12, fontFamily: t.fonts.bodyBold }}>
      {'★'.repeat(filled) + '☆'.repeat(5 - filled)}
    </Text>
  );
}

function StatCard({ value, label }: { value: string; label: string }) {
  const t = useTheme();
  return (
    <View
      style={{
        flex: 1,
        backgroundColor: t.colors.surface,
        borderWidth: 1,
        borderColor: t.colors.border,
        borderRadius: 13,
        padding: 12,
        alignItems: 'center',
      }}>
      <Text style={{ fontFamily: t.fonts.displayBold, fontSize: 19, color: t.colors.text }}>{value}</Text>
      <Text style={{ fontSize: 11, color: t.colors.textFaint, fontFamily: t.fonts.bodySemiBold, marginTop: 2 }}>
        {label}
      </Text>
    </View>
  );
}

function ReviewCard({ review, index }: { review: ReviewDoc; index: number }) {
  const t = useTheme();
  const avatarColor = REVIEW_AVATAR_COLORS[index % REVIEW_AVATAR_COLORS.length];
  const initial = (review.customerUid || '?').slice(0, 1).toUpperCase();
  return (
    <View
      style={{
        backgroundColor: t.colors.surface,
        borderWidth: 1,
        borderColor: t.colors.border,
        borderRadius: 14,
        padding: 14,
        gap: 8,
      }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
          <View
            style={{
              width: 30,
              height: 30,
              borderRadius: 15,
              backgroundColor: avatarColor,
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            <Text style={{ color: '#fff', fontFamily: t.fonts.bodyBold, fontSize: 13 }}>{initial}</Text>
          </View>
          <Text style={{ fontSize: 13.5, fontFamily: t.fonts.bodyBold, color: t.colors.text }} numberOfLines={1}>
            {review.customerUid}
          </Text>
        </View>
        <Stars value={review.rating} />
      </View>
      {review.text ? (
        <Text style={{ fontSize: 13, color: '#3E4E49', lineHeight: 18 }}>{review.text}</Text>
      ) : null}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
        <View style={{ backgroundColor: '#E1F1E7', borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3 }}>
          <Text style={{ fontSize: 10.5, fontFamily: t.fonts.bodyBold, color: '#167C4A' }}>✓ Verified Purchase</Text>
        </View>
        {review.tags.map(tag => (
          <View
            key={tag}
            style={{ backgroundColor: '#E7F3F0', borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3 }}>
            <Text style={{ fontSize: 10.5, fontFamily: t.fonts.bodyBold, color: t.colors.brand }}>{tag}</Text>
          </View>
        ))}
        <Text style={{ fontSize: 11, color: t.colors.textFaint, marginLeft: 'auto' }}>{timeAgo(review.createdAt)}</Text>
      </View>
    </View>
  );
}

export function ShopProfileScreen({ route }: { route: RouteProp<CustomerStackParamList, 'ShopProfile'> }) {
  const t = useTheme();
  const nav = useNavigation<Nav>();
  const insets = useSafeAreaInsets();
  const [shop, setShop] = useState<ShopProfileResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [saved, setSaved] = useState(false);
  const { shopId } = route.params;

  useEffect(() => {
    api.getShopProfile(shopId).then(s => {
      setShop(s);
      setLoading(false);
    });
    api.isShopSaved(api.getCurrentUid() ?? '', shopId).then(setSaved);
  }, [shopId]);

  const toggleSave = () => {
    api.toggleSaveShop(api.getCurrentUid() ?? '', shopId).then(r => setSaved(r.saved));
  };

  const header = (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingTop: insets.top + 14,
        paddingHorizontal: 16,
        paddingBottom: 14,
        backgroundColor: t.colors.surface,
        borderBottomWidth: 1,
        borderBottomColor: t.colors.border,
      }}>
      <Pressable onPress={() => nav.goBack()} hitSlop={8}>
        <Icon name="chevron-left" size={22} color={t.colors.text} strokeWidth={2.2} />
      </Pressable>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
        <Pressable onPress={toggleSave} hitSlop={8}>
          <Icon name="heart" size={21} color={saved ? t.colors.brand : t.colors.textMuted} fill={saved} strokeWidth={2} />
        </Pressable>
        <Pressable hitSlop={8}>
          <Icon name="share" size={20} color={t.colors.textMuted} strokeWidth={2} />
        </Pressable>
      </View>
    </View>
  );

  if (loading) {
    return (
      <View style={{ flex: 1, backgroundColor: t.colors.bg }}>
        {header}
        <Loading />
      </View>
    );
  }
  if (!shop) {
    return (
      <View style={{ flex: 1, backgroundColor: t.colors.bg }}>
        {header}
        <EmptyState glyph="🏪" title="Shop not found" />
      </View>
    );
  }

  const initial = (shop.name || '?').slice(0, 1).toUpperCase();

  return (
    <View style={{ flex: 1, backgroundColor: t.colors.bg }}>
      {header}
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 24, gap: 14 }}>
        {/* Shop header */}
        <View style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}>
          <View
            style={{
              width: 64,
              height: 64,
              borderRadius: 16,
              backgroundColor: t.colors.brandSoft,
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            <Text style={{ fontFamily: t.fonts.displayBold, fontSize: 26, color: t.colors.brand }}>{initial}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Text style={{ fontSize: 19, fontFamily: t.fonts.display, color: t.colors.text }} numberOfLines={1}>
                {shop.name}
              </Text>
              {shop.badges.includes('verified') ? (
                <View
                  style={{
                    width: 18,
                    height: 18,
                    borderRadius: 9,
                    backgroundColor: '#167C4A',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}>
                  <Icon name="check-sm" size={11} color="#fff" strokeWidth={3} />
                </View>
              ) : null}
            </View>
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 3, alignItems: 'center' }}>
              <Text style={{ color: '#E0A32B', fontFamily: t.fonts.bodyBold, fontSize: 13 }}>
                ★ {shop.rating.toFixed(1)}
              </Text>
              <Text style={{ color: t.colors.textMuted, fontSize: 13 }}>· {shop.area}</Text>
            </View>
          </View>
        </View>

        {/* Trust badges */}
        {shop.badges.length ? (
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
            {shop.badges.map(b => {
              const s = BADGE_STYLES[b];
              return (
                <View
                  key={b}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 4,
                    backgroundColor: s.bg,
                    paddingHorizontal: 10,
                    paddingVertical: 5,
                    borderRadius: 8,
                  }}>
                  {s.check ? <Icon name="check-sm" size={11} color={s.color} strokeWidth={3} /> : null}
                  <Text style={{ fontSize: 11.5, fontFamily: t.fonts.bodyBold, color: s.color }}>{s.label}</Text>
                </View>
              );
            })}
          </View>
        ) : null}

        {/* Stats */}
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <StatCard value={String(shop.ordersFulfilled)} label="orders fulfilled" />
          <StatCard value={`${shop.avgReplyTimeMins} min`} label="avg reply" />
          <StatCard value={shop.rating.toFixed(1)} label={`${shop.ratingCount} ratings`} />
        </View>

        {/* Reviews */}
        <Text
          style={{
            fontSize: 11,
            fontFamily: t.fonts.bodyBold,
            letterSpacing: 0.9,
            color: '#7A8B86',
            marginTop: 4,
          }}>
          REVIEWS
        </Text>
        {shop.recentReviews.length === 0 ? (
          <View
            style={{
              backgroundColor: t.colors.surface,
              borderWidth: 1,
              borderColor: t.colors.border,
              borderRadius: 14,
              padding: 14,
            }}>
            <Text style={{ fontSize: 13, color: t.colors.textMuted }}>No reviews yet.</Text>
          </View>
        ) : (
          shop.recentReviews.map((r, i) => <ReviewCard key={r.id} review={r} index={i} />)
        )}
      </ScrollView>
    </View>
  );
}
