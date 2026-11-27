/**
 * B4 — My replies. Replies this shop has sent (⚡streamMyReplies).
 */
import React, { useEffect, useState } from 'react';
import { View, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text, Icon, QualityLabel, EmptyState, Loading } from '../../components';
import { useTheme } from '../../theme';
import { useShop } from '../../store/shop';
import { api } from '../../api';
import { formatMoney, formatReadyBy, timeAgo } from '../../utils/format';
import type { ReplyDoc } from '../../api/types';

type Reply = ReplyDoc & { requestId: string };

/** Visual treatment per reply type (icon glyph, colors, status badge). */
function replyMeta(type: Reply['type']) {
  switch (type) {
    case 'available':
      return {
        label: 'In stock',
        icon: 'check' as const,
        iconColor: '#167C4A',
        iconBg: '#E1F1E7',
        border: '#CDE7E0',
        badgeText: 'In stock',
        badgeColor: '#fff',
        badgeBg: '#167C4A',
        dim: false,
      };
    case 'can_arrange':
      return {
        label: 'Can arrange',
        icon: 'rupee' as const,
        iconColor: '#B0771A',
        iconBg: '#FBEFD8',
        border: '#E6ECEA',
        badgeText: 'Waiting',
        badgeColor: '#B0771A',
        badgeBg: '#FBEFD8',
        dim: false,
      };
    default:
      return {
        label: "Can't help",
        icon: 'close' as const,
        iconColor: '#9FB0AB',
        iconBg: '#EEF2F1',
        border: '#E6ECEA',
        badgeText: "Can't help",
        badgeColor: '#6D7A76',
        badgeBg: '#EEF2F1',
        dim: true,
      };
  }
}

export function MyRepliesScreen() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { shop } = useShop();
  const [replies, setReplies] = useState<Reply[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!shop) return;
    return api.streamMyReplies(shop.id, r => {
      setReplies(r);
      setLoading(false);
    });
  }, [shop]);

  return (
    <View style={{ flex: 1, backgroundColor: t.colors.bg }}>
      {/* Teal header band */}
      <View style={{ backgroundColor: t.colors.brandDark, paddingHorizontal: 16, paddingTop: insets.top + 16, paddingBottom: 16 }}>
        <Text style={{ fontFamily: t.fonts.display, fontSize: 18, color: t.colors.onBrand }}>Replies sent</Text>
        <Text style={{ fontSize: 12.5, color: '#9FD3C8', marginTop: 2 }}>Offers waiting to be picked</Text>
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 24, gap: 11, flexGrow: 1 }}>
        {loading ? (
          <Loading />
        ) : replies.length === 0 ? (
          <EmptyState glyph="💬" title="No replies yet" message="Reply to incoming requests to win orders." />
        ) : (
          replies.map(r => {
            const m = replyMeta(r.type);
            const details = [formatMoney(r.price), formatReadyBy(r.readyBy)].filter(Boolean).join(' · ');
            return (
              <View
                key={r.id}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 12,
                  backgroundColor: t.colors.surface,
                  borderWidth: 1,
                  borderColor: m.border,
                  borderRadius: 15,
                  padding: 14,
                  opacity: m.dim ? 0.75 : 1,
                }}>
                {/* Icon tile */}
                <View
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 11,
                    backgroundColor: m.iconBg,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}>
                  <Icon name={m.icon} size={20} color={m.iconColor} strokeWidth={2.6} />
                </View>

                {/* Body */}
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={{ fontSize: 14.5, fontFamily: t.fonts.bodyBold, color: t.colors.text }} numberOfLines={1}>
                    {m.label}
                  </Text>
                  <Text style={{ fontSize: 12.5, color: t.colors.textMuted }} numberOfLines={1}>
                    {details || timeAgo(r.createdAt)}
                  </Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 2 }}>
                    {r.qualityLabel ? <QualityLabel label={r.qualityLabel} /> : null}
                    <Text style={{ fontSize: 11.5, color: t.colors.textFaint }}>{timeAgo(r.createdAt)}</Text>
                  </View>
                </View>

                {/* Status badge */}
                <View style={{ backgroundColor: m.badgeBg, paddingHorizontal: 9, paddingVertical: 5, borderRadius: 7 }}>
                  <Text style={{ fontSize: 11, fontFamily: t.fonts.bodyBold, color: m.badgeColor }}>{m.badgeText}</Text>
                </View>
              </View>
            );
          })
        )}
      </ScrollView>
    </View>
  );
}
