/**
 * A4 — Searching. Live ⚡replies stream while nearby shops respond. Shows a live
 * count and routes to Compare once replies arrive; offers a widen-area nudge if
 * nothing comes back after a while.
 */
import React, { useEffect, useRef, useState } from 'react';
import { View, ScrollView, Pressable, Animated, Easing } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, type NavigationProp, type RouteProp } from '@react-navigation/native';
import { Text, Icon } from '../../components';
import { useTheme } from '../../theme';
import { api } from '../../api';
import { formatMoney } from '../../utils/format';
import type { ReplyDoc, RequestDoc } from '../../api/types';
import type { CustomerStackParamList } from '../../navigation/types';

type Nav = NavigationProp<CustomerStackParamList>;
const WIDEN_AFTER_MS = 20000;

const qualityText = (q?: string) =>
  q === 'oem' ? 'OEM' : q ? q.charAt(0).toUpperCase() + q.slice(1) : '';

const readyByText = (r?: string) =>
  r === 'today' ? 'Today' : r === '2_days' ? '2 days' : r === '3_4_days' ? '3–4 days' : r ?? 'soon';

export function SearchingScreen({ route }: { route: RouteProp<CustomerStackParamList, 'Searching'> }) {
  const t = useTheme();
  const nav = useNavigation<Nav>();
  const insets = useSafeAreaInsets();
  const { requestId } = route.params;
  const [replies, setReplies] = useState<ReplyDoc[]>([]);
  const [request, setRequest] = useState<RequestDoc | null>(null);
  const [waitedLong, setWaitedLong] = useState(false);

  useEffect(() => api.streamReplies(requestId, setReplies), [requestId]);
  useEffect(() => {
    api.getRequest(requestId).then(setRequest);
  }, [requestId]);
  useEffect(() => {
    const id = setTimeout(() => setWaitedLong(true), WIDEN_AFTER_MS);
    return () => clearTimeout(id);
  }, []);

  // Radar ping + status-dot pulse animations
  const ping1 = useRef(new Animated.Value(0)).current;
  const ping2 = useRef(new Animated.Value(0)).current;
  const dot = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const ring = (v: Animated.Value, delay: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(v, { toValue: 1, duration: 2200, easing: Easing.out(Easing.ease), useNativeDriver: true }),
        ]),
      );
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(dot, { toValue: 1, duration: 800, useNativeDriver: true }),
        Animated.timing(dot, { toValue: 0, duration: 800, useNativeDriver: true }),
      ]),
    );
    const a = ring(ping1, 0);
    const b = ring(ping2, 1100);
    a.start();
    b.start();
    pulse.start();
    return () => {
      a.stop();
      b.stop();
      pulse.stop();
    };
  }, [ping1, ping2, dot]);

  const count = replies.length;
  const shopsNotified = request?.shopsNotified ?? 0;
  const stillLooking = Math.max(0, shopsNotified - count);

  const v = request?.vehicle;
  const subtitle = [
    v ? `${v.make} ${v.model}` : null,
    v?.year ? String(v.year) : null,
    request && request.qualityPref !== 'any' ? qualityText(request.qualityPref) : null,
  ]
    .filter(Boolean)
    .join(' · ');

  const openCompare = () =>
    nav.navigate(request?.mode === 'list' ? 'CompareListQuotes' : 'Compare', { requestId });

  const ringStyle = (v2: Animated.Value) => ({
    position: 'absolute' as const,
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: t.colors.brand,
    opacity: v2.interpolate({ inputRange: [0, 1], outputRange: [0.18, 0] }),
    transform: [{ scale: v2.interpolate({ inputRange: [0, 1], outputRange: [0.42, 1] }) }],
  });

  return (
    <View style={{ flex: 1, backgroundColor: t.colors.bg }}>
      {/* Header */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 13,
          paddingTop: insets.top + 12,
          paddingHorizontal: 16,
          paddingBottom: 14,
          backgroundColor: t.colors.surface,
          borderBottomWidth: 1,
          borderBottomColor: t.colors.border,
        }}>
        <Pressable onPress={() => nav.goBack()} hitSlop={8}>
          <Icon name="chevron-left" size={22} color={t.colors.text} strokeWidth={2.2} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 16.5, fontFamily: t.fonts.displayBold, color: t.colors.text }} numberOfLines={1}>
            {request?.item ?? 'Finding it…'}
          </Text>
          {subtitle ? (
            <Text style={{ fontSize: 12, color: t.colors.textFaint, marginTop: 1 }} numberOfLines={1}>
              {subtitle}
            </Text>
          ) : null}
        </View>
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}>
        {/* Radar */}
        <View style={{ paddingTop: 26, paddingHorizontal: 16, paddingBottom: 10, alignItems: 'center' }}>
          <View style={{ width: 150, height: 150, alignItems: 'center', justifyContent: 'center' }}>
            <Animated.View style={ringStyle(ping1)} />
            <Animated.View style={ringStyle(ping2)} />
            <View
              style={{
                width: 70,
                height: 70,
                borderRadius: 35,
                backgroundColor: t.colors.brand,
                alignItems: 'center',
                justifyContent: 'center',
                shadowColor: t.colors.brand,
                shadowOpacity: 0.35,
                shadowRadius: 13,
                shadowOffset: { width: 0, height: 10 },
                elevation: 6,
              }}>
              <Icon name="search" size={34} color={t.colors.onBrand} strokeWidth={2.2} />
            </View>
          </View>

          <Text style={{ fontFamily: t.fonts.display, fontSize: 22, color: t.colors.text, marginTop: 16 }}>
            Finding it…
          </Text>
          <Text style={{ fontSize: 14, color: t.colors.textMuted, marginTop: 5 }}>
            {shopsNotified > 0
              ? `Reaching ${shopsNotified} shops in ${request?.area ?? 'your area'}`
              : 'Reaching shops near you'}
          </Text>

          {/* Live status pill */}
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 9,
              marginTop: 14,
              backgroundColor: '#EDF7F3',
              borderWidth: 1,
              borderColor: '#DCEBE6',
              borderRadius: 20,
              paddingVertical: 8,
              paddingHorizontal: 16,
            }}>
            <Animated.View
              style={{
                width: 9,
                height: 9,
                borderRadius: 4.5,
                backgroundColor: '#22A366',
                opacity: dot.interpolate({ inputRange: [0, 1], outputRange: [1, 0.35] }),
              }}
            />
            <Text style={{ fontSize: 13.5, fontFamily: t.fonts.bodyBold, color: t.colors.text }}>
              {count} replied
            </Text>
            <Text style={{ fontSize: 13.5, color: '#7A8B86' }}>· {stillLooking} still looking</Text>
          </View>
        </View>

        {/* First replies */}
        {(count > 0 || stillLooking > 0) && (
          <Text
            style={{
              paddingTop: 14,
              paddingHorizontal: 16,
              paddingBottom: 6,
              fontSize: 11,
              letterSpacing: 0.9,
              fontFamily: t.fonts.bodyBold,
              color: '#7A8B86',
            }}>
            FIRST REPLIES
          </Text>
        )}

        <View style={{ paddingHorizontal: 16, gap: 10 }}>
          {replies.map(r => {
            const arrange = r.type === 'can_arrange';
            const unavailable = r.type === 'no';
            const sub = unavailable
              ? 'Not available'
              : arrange
              ? `Can arrange · ${readyByText(r.readyBy)}`
              : `In stock${r.price ? ` · ${formatMoney(r.price)}` : ''}`;
            const badge = unavailable ? 'No' : arrange ? 'Arrange' : 'In stock';
            const avatarBg = arrange ? t.colors.warningSoft : unavailable ? t.colors.dangerSoft : t.colors.brandSoft;
            const avatarFg = arrange ? '#B0771A' : unavailable ? t.colors.danger : t.colors.brand;
            const badgeBg = arrange ? t.colors.warning : unavailable ? t.colors.dangerSoft : t.colors.successSoft;
            const badgeFg = arrange ? t.colors.onBrand : unavailable ? t.colors.danger : t.colors.success;
            return (
              <Pressable
                key={r.id}
                onPress={openCompare}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 10,
                  backgroundColor: t.colors.surface,
                  borderWidth: 1,
                  borderColor: t.colors.border,
                  borderRadius: 14,
                  paddingVertical: 13,
                  paddingHorizontal: 14,
                }}>
                <View
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: 9,
                    backgroundColor: avatarBg,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}>
                  <Text style={{ fontFamily: t.fonts.displayBold, fontSize: 15, color: avatarFg }}>
                    {(r.shopName ?? '?').charAt(0).toUpperCase()}
                  </Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 14, fontFamily: t.fonts.bodyBold, color: t.colors.text }} numberOfLines={1}>
                    {r.shopName}
                  </Text>
                  <Text style={{ fontSize: 12, color: t.colors.textMuted, marginTop: 1 }} numberOfLines={1}>
                    {sub}
                  </Text>
                </View>
                <View style={{ backgroundColor: badgeBg, borderRadius: 7, paddingVertical: 4, paddingHorizontal: 9 }}>
                  <Text style={{ fontSize: 11, fontFamily: t.fonts.bodyBold, color: badgeFg }}>{badge}</Text>
                </View>
              </Pressable>
            );
          })}

          {/* Pending shop skeleton */}
          {stillLooking > 0 && (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 10,
                backgroundColor: t.colors.surface,
                borderWidth: 1,
                borderStyle: 'dashed',
                borderColor: '#D7E0DD',
                borderRadius: 14,
                paddingVertical: 13,
                paddingHorizontal: 14,
                opacity: 0.65,
              }}>
              <View style={{ width: 34, height: 34, borderRadius: 9, backgroundColor: t.colors.bg }} />
              <View style={{ flex: 1 }}>
                <View style={{ height: 9, width: 120, borderRadius: 4, backgroundColor: '#E4EAE8' }} />
                <View style={{ height: 8, width: 80, borderRadius: 4, backgroundColor: '#EEF2F1', marginTop: 6 }} />
              </View>
            </View>
          )}
        </View>

        {/* Widen-area nudge */}
        {waitedLong && (
          <View
            style={{
              margin: 16,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 11,
              backgroundColor: '#FFF7EC',
              borderWidth: 1,
              borderColor: '#F0DCB4',
              borderRadius: 14,
              paddingVertical: 13,
              paddingHorizontal: 14,
            }}>
            <Icon name="alert-circle" size={20} color="#B0771A" strokeWidth={2} />
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 13.5, fontFamily: t.fonts.bodyBold, color: '#B0771A' }}>Taking a while?</Text>
              <Text style={{ fontSize: 12.5, color: '#8A6A2A', marginTop: 1 }}>
                Widen your area to reach more shops.
              </Text>
            </View>
            <Pressable
              onPress={() => nav.goBack()}
              style={{ backgroundColor: t.colors.warning, borderRadius: 10, paddingVertical: 8, paddingHorizontal: 12 }}>
              <Text style={{ fontSize: 12.5, fontFamily: t.fonts.bodyBold, color: t.colors.onBrand }}>Widen</Text>
            </Pressable>
          </View>
        )}
      </ScrollView>
    </View>
  );
}
