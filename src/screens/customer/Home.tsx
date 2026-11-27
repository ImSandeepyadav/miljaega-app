/**
 * A2 — Home & search. Search entry, category pills, and the customer's recent
 * requests (⚡streamMyRequests). Tapping anything routes into the request flow.
 */
import React, { useEffect, useState } from 'react';
import { View, ScrollView, Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, type NavigationProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Text, Icon, Gradient } from '../../components';
import { useTheme } from '../../theme';
import { useSession } from '../../store/session';
import { api } from '../../api';
import type { CategoryDoc } from '../../api/types';
import type { CustomerStackParamList } from '../../navigation/types';

type Nav = NativeStackNavigationProp<CustomerStackParamList> & NavigationProp<CustomerStackParamList>;

// Design's sample recent searches — tapping prefills a new request.
const RECENT_SEARCHES = ['Amul butter 500g', 'Dolo 650 strip', 'Type-C charger 65W'];

export function HomeScreen() {
  const t = useTheme();
  const nav = useNavigation<Nav>();
  const uid = useSession(s => s.uid);
  const [categories, setCategories] = useState<CategoryDoc[]>([]);
  const insets = useSafeAreaInsets();

  useEffect(() => {
    api.listCategories().then(setCategories);
  }, []);

  return (
    <View style={{ flex: 1, backgroundColor: t.colors.bg }}>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 6, paddingBottom: 24 }}>
        {/* Location header */}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingHorizontal: 18,
            paddingTop: 10,
            paddingBottom: 4,
          }}>
          <View style={{ gap: 3 }}>
            <Text style={{ fontSize: 10, letterSpacing: 1, color: t.colors.textFaint, fontFamily: t.fonts.bodyBold }}>
              SEARCHING IN
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
              <Icon name="pin" size={15} color={t.colors.brand} strokeWidth={2.2} />
              <Text style={{ fontSize: 15, fontFamily: t.fonts.bodyBold, color: t.colors.text }}>
                Sector 14, Gurugram
              </Text>
              <Icon name="chevron-down" size={15} color={t.colors.textFaint} strokeWidth={2.4} />
            </View>
          </View>
          <Pressable
            onPress={() => nav.navigate('Tabs', { screen: 'Profile' } as any)}
            style={{
              width: 38,
              height: 38,
              borderRadius: 19,
              backgroundColor: t.colors.brand,
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            <Text style={{ color: t.colors.onBrand, fontFamily: t.fonts.display, fontSize: 16 }}>
              {(uid ?? 'A').slice(0, 1).toUpperCase()}
            </Text>
          </Pressable>
        </View>

        {/* Heading */}
        <View style={{ paddingHorizontal: 18, paddingVertical: 14 }}>
          <Text style={{ fontFamily: t.fonts.displayBold, fontSize: 30, lineHeight: 31, letterSpacing: -0.6, color: t.colors.text }}>
            What do you need?
          </Text>
          <Text style={{ fontSize: 14, color: t.colors.textMuted, marginTop: 7, lineHeight: 20, maxWidth: 300 }}>
            Search once — nearby shops reply with price & availability.
          </Text>
        </View>

        {/* Search bar (tap to create a request) */}
        <View style={{ paddingHorizontal: 18 }}>
          <Pressable
            onPress={() => nav.navigate('CreateRequest')}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 11,
              backgroundColor: t.colors.surface,
              borderWidth: 1,
              borderColor: t.colors.border,
              borderRadius: 16,
              paddingHorizontal: 15,
              paddingVertical: 15,
              shadowColor: '#0F5A50',
              shadowOpacity: 0.07,
              shadowRadius: 22,
              shadowOffset: { width: 0, height: 8 },
              elevation: 2,
            }}>
            <Icon name="search" size={20} color={t.colors.textFaint} strokeWidth={2.2} />
            <Text style={{ flex: 1, fontSize: 15, color: t.colors.textFaint }}>Search any product or brand</Text>
            <View style={{ width: 1, height: 20, backgroundColor: t.colors.border }} />
            <Icon name="camera" size={21} color={t.colors.brand} strokeWidth={2} />
          </Pressable>
        </View>

        {/* Category pills */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8, paddingHorizontal: 18, paddingTop: 16, paddingBottom: 4 }}>
          {categories.map((c, i) => {
            const selected = i === 0;
            return (
              <Pressable
                key={c.id}
                onPress={() => nav.navigate('CreateRequest', { categoryId: c.id })}
                style={{
                  backgroundColor: selected ? t.colors.brand : t.colors.surface,
                  borderWidth: selected ? 0 : 1,
                  borderColor: t.colors.border,
                  paddingHorizontal: 15,
                  paddingVertical: 9,
                  borderRadius: 20,
                }}>
                <Text
                  style={{
                    fontSize: 13.5,
                    fontFamily: selected ? t.fonts.bodyBold : t.fonts.bodySemiBold,
                    color: selected ? t.colors.onBrand : t.colors.text,
                  }}>
                  {c.name}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Recent searches */}
        <Text
          style={{
            paddingHorizontal: 18,
            paddingTop: 18,
            paddingBottom: 8,
            fontSize: 12,
            letterSpacing: 0.9,
            fontFamily: t.fonts.bodyBold,
            color: t.colors.textFaint,
          }}>
          RECENT SEARCHES
        </Text>
        <View style={{ paddingHorizontal: 18, gap: 9 }}>
          {RECENT_SEARCHES.map(item => (
            <Pressable
              key={item}
              onPress={() => nav.navigate('CreateRequest', { item })}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 12,
                backgroundColor: t.colors.surface,
                borderWidth: 1,
                borderColor: t.colors.border,
                borderRadius: 13,
                paddingHorizontal: 14,
                paddingVertical: 13,
              }}>
              <Icon name="clock" size={17} color={t.colors.textFaint} strokeWidth={2} />
              <Text style={{ flex: 1, fontSize: 14.5, fontFamily: t.fonts.bodyMedium, color: t.colors.text }} numberOfLines={1}>
                {item}
              </Text>
              <Icon name="chevron-right" size={16} color={t.colors.borderStrong} strokeWidth={2.4} />
            </Pressable>
          ))}
        </View>

        {/* Promo card */}
        <Pressable onPress={() => nav.navigate('CreateRequest')} style={{ marginHorizontal: 18, marginTop: 20 }}>
          <Gradient colors={[t.colors.brand, t.colors.brandDark]} direction="diag" radius={18}>
            <View style={{ padding: 18, overflow: 'hidden' }}>
              <View
                style={{
                  position: 'absolute',
                  right: -18,
                  bottom: -22,
                  width: 96,
                  height: 96,
                  borderRadius: 48,
                  backgroundColor: 'rgba(255,255,255,0.08)',
                }}
              />
              <Text style={{ fontFamily: t.fonts.display, fontSize: 17, color: t.colors.onBrand }}>
                Nobody has it in stock?
              </Text>
              <Text style={{ fontSize: 13.5, color: '#BFE4DC', marginTop: 5, lineHeight: 19, maxWidth: 250 }}>
                A shop will source it and tell you exactly by when.
              </Text>
            </View>
          </Gradient>
        </Pressable>
      </ScrollView>
    </View>
  );
}
