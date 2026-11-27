/**
 * A14 — Notifications. ⚡streamNotifications list; tapping marks read and deep-links
 * to the order/request. Registers the device for push via useFcm.
 */
import React, { useEffect, useState } from 'react';
import { View, ScrollView, Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, type NavigationProp } from '@react-navigation/native';
import { Text, Icon, Gradient, EmptyState } from '../../components';
import { useTheme } from '../../theme';
import { useSession } from '../../store/session';
import { useFcm } from '../../notifications/useFcm';
import { api } from '../../api';
import { timeAgo } from '../../utils/format';
import type { NotificationDoc } from '../../api/types';
import type { CustomerStackParamList } from '../../navigation/types';

type Nav = NavigationProp<CustomerStackParamList>;

// Icon + accent treatment per notification type. Falls back to a brand bell.
type RowStyle = { icon: string; bg: string; color: string };
const ROW_STYLE: Record<string, RowStyle> = {
  reply: { icon: 'menu', bg: '#E7F3F0', color: '#0F7B6C' },
  request_created: { icon: 'wrench', bg: '#E7F3F0', color: '#0F7B6C' },
  payment_held: { icon: 'lock', bg: '#E7EFFB', color: '#3B7DD8' },
  ready: { icon: 'check', bg: '#FBEFD8', color: '#B0771A' },
  sourcing: { icon: 'box', bg: '#FBEFD8', color: '#B0771A' },
  arrived: { icon: 'box', bg: '#FBEFD8', color: '#B0771A' },
  completed: { icon: 'check-circle', bg: '#E1F1E7', color: '#167C4A' },
  refund: { icon: 'rupee', bg: '#E1F1E7', color: '#167C4A' },
};

export function NotificationsScreen() {
  const t = useTheme();
  const nav = useNavigation<Nav>();
  const insets = useSafeAreaInsets();
  const uid = useSession(s => s.uid);
  const [items, setItems] = useState<NotificationDoc[]>([]);

  useFcm(!!uid);
  useEffect(() => {
    if (!uid) return;
    return api.streamNotifications(uid, setItems);
  }, [uid]);

  const onTap = (n: NotificationDoc) => {
    if (uid && !n.read) api.markNotificationRead(uid, n.id);
    if (n.data.orderId) nav.navigate('Tracking', { orderId: n.data.orderId });
    else if (n.data.requestId) nav.navigate('Compare', { requestId: n.data.requestId });
  };

  return (
    <View style={{ flex: 1, backgroundColor: t.colors.bg }}>
      {/* Fixed header bar */}
      <View
        style={{
          backgroundColor: t.colors.surface,
          paddingHorizontal: 16,
          paddingTop: insets.top + 14,
          paddingBottom: 12,
          borderBottomWidth: 1,
          borderBottomColor: t.colors.border,
        }}>
        <Text style={{ fontFamily: t.fonts.display, fontSize: 18, color: t.colors.text }}>Updates</Text>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 14, paddingBottom: 24, gap: 14 }}>
        {/* Lock-screen push preview (illustrative) */}
        <Gradient colors={['#183028', '#0d1c17']} direction="diag" radius={18}>
          <View style={{ padding: 16, paddingHorizontal: 15 }}>
            <Text
              style={{
                fontSize: 11,
                fontFamily: t.fonts.bodyBold,
                letterSpacing: 1.1,
                color: '#7FA69C',
              }}>
              LOCK SCREEN
            </Text>
            <Text
              style={{
                fontFamily: t.fonts.displayBold,
                fontSize: 34,
                color: '#fff',
                textAlign: 'center',
                marginTop: 8,
                marginBottom: 4,
              }}>
              9:30
            </Text>
            <Text style={{ fontSize: 12, color: '#9FBAB2', textAlign: 'center', marginBottom: 14 }}>Tue, 2 Jul</Text>

            <View style={{ gap: 8 }}>
              <View
                style={{
                  backgroundColor: 'rgba(255,255,255,0.14)',
                  borderRadius: 13,
                  paddingVertical: 11,
                  paddingHorizontal: 12,
                  flexDirection: 'row',
                  gap: 10,
                  alignItems: 'center',
                }}>
                <View
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: 8,
                    backgroundColor: t.colors.accent,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}>
                  <Icon name="search" size={15} color="#07231d" strokeWidth={2.4} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 12.5, fontFamily: t.fonts.bodyBold, color: '#fff' }}>MilJaega</Text>
                  <Text style={{ fontSize: 12, color: '#DCEBE6' }}>
                    New replies in — 3 shops answered your clutch plate request
                  </Text>
                </View>
              </View>

              <View
                style={{
                  backgroundColor: 'rgba(255,255,255,0.14)',
                  borderRadius: 13,
                  paddingVertical: 11,
                  paddingHorizontal: 12,
                  flexDirection: 'row',
                  gap: 10,
                  alignItems: 'center',
                }}>
                <View
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: 8,
                    backgroundColor: t.colors.warning,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}>
                  <Icon name="menu" size={15} color="#07231d" strokeWidth={2.2} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 12.5, fontFamily: t.fonts.bodyBold, color: '#fff' }}>MilJaega Shops</Text>
                  <Text style={{ fontSize: 12, color: '#DCEBE6' }}>New request — Pulsar 150 clutch plate · 1.2 km</Text>
                </View>
              </View>
            </View>
          </View>
        </Gradient>

        {/* In-app section label */}
        <Text
          style={{
            fontSize: 11,
            fontFamily: t.fonts.bodyBold,
            letterSpacing: 0.9,
            color: '#7A8B86',
          }}>
          IN APP
        </Text>

        {items.length === 0 ? (
          <EmptyState glyph="🔔" title="You're all caught up" message="Replies, payment and pickup updates show here." />
        ) : (
          <View style={{ gap: 10 }}>
            {items.map(n => {
              const rs = ROW_STYLE[n.type] ?? { icon: 'bell', bg: '#E7F3F0', color: '#0F7B6C' };
              return (
                <Pressable
                  key={n.id}
                  onPress={() => onTap(n)}
                  style={({ pressed }) => ({
                    backgroundColor: t.colors.surface,
                    borderWidth: 1,
                    borderColor: t.colors.border,
                    borderRadius: 14,
                    paddingVertical: 13,
                    paddingHorizontal: 14,
                    flexDirection: 'row',
                    gap: 12,
                    opacity: pressed ? 0.9 : 1,
                  })}>
                  <View
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: 10,
                      backgroundColor: rs.bg,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}>
                    <Icon name={rs.icon} size={18} color={rs.color} strokeWidth={2} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 14, lineHeight: 19, color: t.colors.text }}>
                      <Text style={{ fontFamily: t.fonts.bodyBold, color: t.colors.text }}>{n.title}</Text>
                      <Text style={{ fontFamily: t.fonts.bodySemiBold, color: t.colors.text }}>{' ' + n.body}</Text>
                    </Text>
                    <Text style={{ fontSize: 12, color: t.colors.textFaint, marginTop: 2 }}>
                      {timeAgo(n.createdAt)}
                    </Text>
                  </View>
                  {!n.read ? (
                    <View
                      style={{
                        width: 8,
                        height: 8,
                        borderRadius: 4,
                        backgroundColor: t.colors.brand,
                        marginTop: 6,
                      }}
                    />
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        )}
      </ScrollView>
    </View>
  );
}
