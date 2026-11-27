/**
 * B2 — Incoming requests. ⚡matched open requests for this owner. Tap to reply.
 */
import React, { useEffect, useState } from 'react';
import { View, ScrollView, Pressable, Image } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, type NavigationProp } from '@react-navigation/native';
import { Text, Icon, Loading, EmptyState } from '../../components';
import { useTheme } from '../../theme';
import { useShop } from '../../store/shop';
import { api } from '../../api';
import { formatVehicle, timeAgo } from '../../utils/format';
import type { RequestDoc, QualityPref } from '../../api/types';
import type { ShopStackParamList } from '../../navigation/types';

type Nav = NavigationProp<ShopStackParamList>;

const QUALITY_LABEL: Record<QualityPref, string> = {
  genuine: 'Genuine',
  oem: 'OEM',
  aftermarket: 'Aftermarket',
  any: 'Any',
};

export function IncomingScreen() {
  const t = useTheme();
  const nav = useNavigation<Nav>();
  const { shop, ownerUid } = useShop();
  const [requests, setRequests] = useState<RequestDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [autoNames, setAutoNames] = useState<Set<string>>(new Set());
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (!ownerUid) return;
    return api.streamIncomingRequests(ownerUid, r => {
      setRequests(r);
      setLoading(false);
    });
  }, [ownerUid]);

  // Which requests the catalog would auto-answer (matching item + auto-reply on).
  useEffect(() => {
    const sid = shop?.id;
    if (!sid) return;
    Promise.all([api.getCatalog(sid), api.getCatalogAutoReply(sid)]).then(([items, master]) => {
      setAutoNames(master ? new Set(items.filter(i => i.autoReply).map(i => i.name.toLowerCase())) : new Set());
    });
  }, [shop?.id]);

  const online = shop?.online ?? false;

  return (
    <View style={{ flex: 1, backgroundColor: t.colors.bg }}>
      {/* Dark-teal shop header */}
      <View
        style={{
          backgroundColor: t.colors.brandDark,
          paddingTop: insets.top + 14,
          paddingBottom: 15,
          paddingHorizontal: 16,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 12,
        }}>
        <View
          style={{
            width: 40,
            height: 40,
            borderRadius: 11,
            backgroundColor: t.colors.accent,
            alignItems: 'center',
            justifyContent: 'center',
          }}>
          <Text style={{ fontFamily: t.fonts.displayBold, fontSize: 17, color: '#07231d' }}>
            {(shop?.name ?? 'M').slice(0, 1).toUpperCase()}
          </Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 15.5, fontFamily: t.fonts.bodyBold, color: t.colors.onBrand }} numberOfLines={1}>
            {shop?.name ?? 'My Shop'}
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 }}>
            <View
              style={{
                width: 7,
                height: 7,
                borderRadius: 3.5,
                backgroundColor: online ? '#5BE0B4' : t.colors.textFaint,
              }}
            />
            <Text style={{ fontSize: 12, color: '#9FD3C8' }} numberOfLines={1}>
              {online ? 'Online' : 'Offline'}
              {shop?.area ? ` · ${shop.area}` : ''}
            </Text>
          </View>
        </View>
        <Pressable
          onPress={() => shop && nav.navigate('ChatWithCustomer', { shopId: shop.id })}
          hitSlop={8}
          style={{ marginRight: 4 }}>
          <Icon name="send" size={20} color="#CFE7E1" strokeWidth={2} />
        </Pressable>
        <View>
          <Icon name="bell" size={22} color="#CFE7E1" strokeWidth={2} />
          <View
            style={{
              position: 'absolute',
              top: -2,
              right: -2,
              width: 8,
              height: 8,
              borderRadius: 4,
              backgroundColor: t.colors.warning,
              borderWidth: 1.5,
              borderColor: t.colors.brandDark,
            }}
          />
        </View>
      </View>

      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 16, paddingBottom: 24 }}>
        {/* Offline notice */}
        {shop && !online ? (
          <View
            style={{
              backgroundColor: t.colors.warningSoft,
              borderRadius: t.radius.md,
              padding: 12,
              marginBottom: 12,
            }}>
            <Text style={{ fontFamily: t.fonts.bodyBold, fontSize: 12.5, color: '#B0771A' }}>You're offline</Text>
            <Text style={{ fontSize: 12, color: t.colors.textMuted, marginTop: 2 }}>
              Turn online in Settings to receive new requests.
            </Text>
          </View>
        ) : null}

        {/* Section header */}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 12,
          }}>
          <Text
            style={{
              fontSize: 11,
              fontFamily: t.fonts.bodyBold,
              letterSpacing: 0.9,
              color: '#7A8B86',
            }}>
            NEARBY REQUESTS
          </Text>
          {requests.length > 0 ? (
            <View
              style={{
                backgroundColor: '#FBEFD8',
                paddingHorizontal: 9,
                paddingVertical: 4,
                borderRadius: 7,
              }}>
              <Text style={{ fontSize: 11, fontFamily: t.fonts.bodyBold, color: '#B0771A' }}>
                {requests.length} new
              </Text>
            </View>
          ) : null}
        </View>

        {loading ? (
          <Loading />
        ) : requests.length === 0 ? (
          <EmptyState glyph="📥" title="No requests right now" message="New matching requests will appear here instantly." />
        ) : (
          <View style={{ gap: 11 }}>
            {requests.map(r => {
              const isList = r.mode === 'list';
              const subtitle = isList
                ? `${r.items?.length ?? 0} items`
                : [formatVehicle(r.vehicle), QUALITY_LABEL[r.qualityPref]].filter(Boolean).join(' · ');
              const autoReplied = autoNames.has(r.item.toLowerCase());
              return (
                <Pressable
                  key={r.id}
                  onPress={() => nav.navigate(isList ? 'ReplyListQuote' : 'Reply', { requestId: r.id })}
                  style={{
                    backgroundColor: t.colors.surface,
                    borderWidth: 1,
                    borderColor: t.colors.border,
                    borderRadius: 15,
                    padding: 14,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 12,
                  }}>
                  {r.photoUrl ? (
                    <Image
                      source={{ uri: r.photoUrl }}
                      style={{ width: 48, height: 48, borderRadius: 11, backgroundColor: t.colors.bg }}
                    />
                  ) : (
                    <View
                      style={{
                        width: 48,
                        height: 48,
                        borderRadius: 11,
                        backgroundColor: t.colors.bg,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}>
                      <Icon name="circle" size={20} color="#9FB0AB" strokeWidth={2} />
                    </View>
                  )}
                  <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
                      <Text style={{ flexShrink: 1, fontSize: 15, fontFamily: t.fonts.bodyBold, color: t.colors.text }} numberOfLines={1}>
                        {r.item}
                      </Text>
                      {autoReplied ? (
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: t.colors.brandSoft, borderRadius: 6, paddingVertical: 2, paddingHorizontal: 6 }}>
                          <Icon name="bolt" size={10} color={t.colors.brand} fill strokeWidth={0} />
                          <Text style={{ fontSize: 10, fontFamily: t.fonts.bodyBold, color: t.colors.brand }}>Auto-replied</Text>
                        </View>
                      ) : null}
                    </View>
                    {subtitle ? (
                      <Text style={{ fontSize: 12.5, color: t.colors.textMuted, marginTop: 1 }} numberOfLines={1}>
                        {subtitle}
                      </Text>
                    ) : null}
                    <Text style={{ fontSize: 11.5, color: t.colors.textFaint, marginTop: 3 }} numberOfLines={1}>
                      {[r.area, timeAgo(r.createdAt), `${r.shopsNotified} shops asked`].filter(Boolean).join(' · ')}
                    </Text>
                  </View>
                  <Icon name="chevron-right" size={18} color={t.colors.brandDark} strokeWidth={2.4} />
                </Pressable>
              );
            })}
          </View>
        )}
      </ScrollView>
    </View>
  );
}
