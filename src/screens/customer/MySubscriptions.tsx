/**
 * A24b — My subscriptions. Active/paused repeats with next date + Skip next /
 * Pause·Resume, and a manage mode to cancel.
 */
import React, { useEffect, useState } from 'react';
import { View, ScrollView, Pressable } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Text, ScreenHeader, EmptyState } from '../../components';
import { useTheme } from '../../theme';
import { api } from '../../api';
import type { SubscriptionDoc } from '../../api/types';

const fmt = (iso: string) => new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });

export function MySubscriptionsScreen() {
  const t = useTheme();
  const nav = useNavigation();
  const [subs, setSubs] = useState<SubscriptionDoc[]>([]);
  const [managing, setManaging] = useState(false);

  useEffect(() => api.streamSubscriptions(api.getCurrentUid() ?? '', setSubs), []);
  const activeCount = subs.filter(s => s.status === 'active').length;

  return (
    <View style={{ flex: 1, backgroundColor: t.colors.bg }}>
      <ScreenHeader title="My subscriptions" subtitle={`${activeCount} active`} onBack={() => nav.goBack()} />
      {subs.length === 0 ? (
        <EmptyState glyph="🔁" title="No subscriptions" message="Set up a repeat from any order to see it here." />
      ) : (
        <ScrollView contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 24 }}>
          {subs.map(s => {
            const active = s.status === 'active';
            return (
              <View key={s.id} style={{ backgroundColor: t.colors.surface, borderWidth: 1, borderColor: t.colors.border, borderRadius: 15, padding: 14, ...t.elevation.card }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <View style={{ width: 44, height: 44, borderRadius: 12, backgroundColor: t.colors.brandSoft, alignItems: 'center', justifyContent: 'center' }}>
                    <Text style={{ fontFamily: t.fonts.displayBold, fontSize: 18, color: t.colors.brand }}>{s.item.charAt(0)}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 14.5, fontFamily: t.fonts.bodyBold, color: t.colors.text }} numberOfLines={1}>{s.item} · ×{s.qty}</Text>
                    <Text style={{ fontSize: 12, color: t.colors.textMuted, marginTop: 1, textTransform: 'capitalize' }}>{s.shopName} · {s.frequency}</Text>
                  </View>
                  <View style={{ backgroundColor: active ? t.colors.successSoft : t.colors.warningSoft, borderRadius: 7, paddingVertical: 5, paddingHorizontal: 9 }}>
                    <Text style={{ fontSize: 11, fontFamily: t.fonts.bodyBold, color: active ? t.colors.success : t.colors.warning }}>{active ? 'Active' : 'Paused'}</Text>
                  </View>
                </View>

                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 11, paddingTop: 11, borderTopWidth: 1, borderTopColor: '#F0F3F1' }}>
                  <Text style={{ fontSize: 12.5, color: t.colors.textMuted }}>
                    Next: <Text style={{ fontFamily: t.fonts.bodyBold, color: t.colors.text }}>{fmt(s.nextDate)}</Text>
                  </Text>
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    {managing ? (
                      <Pressable onPress={() => api.cancelSubscription(s.id)} style={{ backgroundColor: t.colors.dangerSoft, borderRadius: 9, paddingVertical: 6, paddingHorizontal: 11 }}>
                        <Text style={{ fontSize: 12, fontFamily: t.fonts.bodyBold, color: t.colors.danger }}>Cancel</Text>
                      </Pressable>
                    ) : (
                      <>
                        <Pressable onPress={() => api.skipNextSubscription(s.id)} style={{ backgroundColor: t.colors.surfaceAlt, borderWidth: 1, borderColor: t.colors.border, borderRadius: 9, paddingVertical: 6, paddingHorizontal: 11 }}>
                          <Text style={{ fontSize: 12, fontFamily: t.fonts.bodyBold, color: t.colors.textMuted }}>Skip next</Text>
                        </Pressable>
                        <Pressable
                          onPress={() => (active ? api.pauseSubscription(s.id) : api.resumeSubscription(s.id))}
                          style={{ backgroundColor: active ? t.colors.warningSoft : t.colors.brandSoft, borderRadius: 9, paddingVertical: 6, paddingHorizontal: 11 }}>
                          <Text style={{ fontSize: 12, fontFamily: t.fonts.bodyBold, color: active ? t.colors.warning : t.colors.brand }}>{active ? 'Pause' : 'Resume'}</Text>
                        </Pressable>
                      </>
                    )}
                  </View>
                </View>
              </View>
            );
          })}

          <Pressable onPress={() => setManaging(m => !m)} style={{ alignItems: 'center', paddingVertical: 6 }}>
            <Text style={{ fontSize: 13.5, fontFamily: t.fonts.bodyBold, color: managing ? t.colors.textMuted : t.colors.danger }}>
              {managing ? 'Done' : 'Cancel a subscription'}
            </Text>
          </Pressable>
        </ScrollView>
      )}
    </View>
  );
}
