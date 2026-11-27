/**
 * B9 — Shop settings. Online toggle (setShopOnline), categories, KYC status, and
 * app actions (register/KYC, switch to customer, sign out).
 */
import React, { useEffect, useState } from 'react';
import { View, ScrollView, Switch, Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, type NavigationProp } from '@react-navigation/native';
import { Text, Icon, Loading } from '../../components';
import { useTheme } from '../../theme';
import { useSession } from '../../store/session';
import { useShop } from '../../store/shop';
import { api } from '../../api';
import type { CategoryDoc, KycStatus } from '../../api/types';
import type { ShopStackParamList } from '../../navigation/types';

type Nav = NavigationProp<ShopStackParamList>;

const KYC_META: Record<KycStatus, { label: string; tone: 'success' | 'warning' | 'danger' }> = {
  verified: { label: 'Verified', tone: 'success' },
  pending: { label: 'Pending', tone: 'warning' },
  rejected: { label: 'Rejected', tone: 'danger' },
};

// Badge colours per tone (design: verified green, pending amber, rejected red).
const TONE_STYLE: Record<'success' | 'warning' | 'danger', { fg: string; bg: string }> = {
  success: { fg: '#167C4A', bg: '#E1F1E7' },
  warning: { fg: '#B0771A', bg: '#FBEFD8' },
  danger: { fg: '#B04336', bg: '#F7E2DF' },
};

export function ShopSettingsScreen() {
  const t = useTheme();
  const nav = useNavigation<Nav>();
  const { shop } = useShop();
  const { reset, setMode } = useSession();
  const [categories, setCategories] = useState<CategoryDoc[]>([]);
  const [saving, setSaving] = useState(false);
  const insets = useSafeAreaInsets();

  useEffect(() => {
    api.listCategories().then(setCategories);
  }, []);

  const toggleOnline = async (value: boolean) => {
    if (!shop) return;
    setSaving(true);
    try {
      await api.setShopOnline(shop.id, value);
    } finally {
      setSaving(false);
    }
  };

  const signOut = () => {
    api.signOut();
    reset();
  };

  if (!shop) {
    return (
      <View style={{ flex: 1, backgroundColor: t.colors.bg, alignItems: 'center', justifyContent: 'center' }}>
        <Loading />
      </View>
    );
  }

  const kyc = KYC_META[shop.kycStatus];
  const kycTone = TONE_STYLE[kyc.tone];
  const catNames = shop.categories
    .map(id => categories.find(c => c.id === id)?.name ?? id)
    .join(', ');
  const verified = shop.kycStatus === 'verified';

  const sectionLabel = {
    fontSize: 11,
    fontFamily: t.fonts.bodyBold,
    letterSpacing: 0.9,
    color: '#7A8B86',
    marginBottom: 8,
  } as const;

  const cardShell = {
    backgroundColor: t.colors.surface,
    borderWidth: 1,
    borderColor: t.colors.border,
    borderRadius: 14,
  } as const;

  return (
    <View style={{ flex: 1, backgroundColor: t.colors.brandDark }}>
      {/* Teal identity header */}
      <View
        style={{
          backgroundColor: t.colors.brandDark,
          paddingTop: insets.top + 12,
          paddingBottom: 20,
          paddingHorizontal: 16,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 14,
        }}>
        <View
          style={{
            width: 52,
            height: 52,
            borderRadius: 14,
            backgroundColor: t.colors.accent,
            alignItems: 'center',
            justifyContent: 'center',
          }}>
          <Text style={{ fontFamily: t.fonts.displayBold, fontSize: 22, color: '#07231d' }}>
            {shop.name.slice(0, 1).toUpperCase()}
          </Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ fontFamily: t.fonts.display, fontSize: 18, color: t.colors.onBrand }} numberOfLines={1}>
            {shop.name}
          </Text>
          <Text style={{ fontSize: 12.5, color: '#9FD3C8', marginTop: 2 }} numberOfLines={1}>
            {catNames ? `${catNames} · ${shop.area}` : shop.area}
          </Text>
        </View>
      </View>

      <ScrollView
        style={{ flex: 1, backgroundColor: t.colors.bg }}
        contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: insets.bottom + 24 }}>
        {/* Accepting requests (online toggle) */}
        <View>
          <View style={[cardShell, { padding: 15, flexDirection: 'row', alignItems: 'center', gap: 12 }]}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 14.5, fontFamily: t.fonts.bodyBold, color: t.colors.text }}>
                Accepting requests
              </Text>
              <Text style={{ fontSize: 12, color: t.colors.textFaint, marginTop: 2 }}>
                {shop.online ? "You're receiving new requests" : "Turn off when you're closed"}
              </Text>
            </View>
            <Switch
              value={shop.online}
              onValueChange={toggleOnline}
              disabled={saving || !verified}
              trackColor={{ true: t.colors.brand, false: t.colors.borderStrong }}
              thumbColor={t.colors.surface}
            />
          </View>
          {!verified ? (
            <Text style={{ fontSize: 12, color: '#B0771A', marginTop: 8, marginLeft: 2 }}>
              Complete verification to go online.
            </Text>
          ) : null}
        </View>

        {/* Your rating */}
        <View>
          <Text style={sectionLabel}>YOUR RATING</Text>
          <View style={[cardShell, { padding: 15, flexDirection: 'row', alignItems: 'center', gap: 14 }]}>
            <View style={{ alignItems: 'center' }}>
              <Text style={{ fontFamily: t.fonts.displayBold, fontSize: 26, color: t.colors.brandDark }}>
                {shop.rating.toFixed(1)}
              </Text>
              <Text style={{ color: t.colors.warning, fontSize: 11, fontFamily: t.fonts.bodyBold }}>
                ★★★★★
              </Text>
            </View>
            <Text style={{ flex: 1, fontSize: 12.5, color: '#3E4E49', lineHeight: 18 }}>
              Based on {shop.ratingCount} ratings.{' '}
              <Text style={{ color: t.colors.textFaint }}>
                {shop.ordersFulfilled} orders fulfilled
              </Text>
            </Text>
          </View>
        </View>

        {/* Grow — feature-expansion tools */}
        <View>
          <Text style={sectionLabel}>GROW</Text>
          <View style={[cardShell, { overflow: 'hidden' }]}>
            <Pressable onPress={() => nav.navigate('MyCatalog')} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderBottomWidth: 1, borderBottomColor: '#F0F3F1' }}>
              <Icon name="box-line" size={19} color={t.colors.textMuted} strokeWidth={2} />
              <Text style={{ flex: 1, fontSize: 14.5, fontFamily: t.fonts.bodyMedium, color: t.colors.text }}>My catalog</Text>
              <Icon name="chevron-right" size={16} color={t.colors.borderStrong} strokeWidth={2.4} />
            </Pressable>
            <Pressable onPress={() => nav.navigate('ShopInsights')} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderBottomWidth: 1, borderBottomColor: '#F0F3F1' }}>
              <Icon name="trending-up" size={19} color={t.colors.textMuted} strokeWidth={2} />
              <Text style={{ flex: 1, fontSize: 14.5, fontFamily: t.fonts.bodyMedium, color: t.colors.text }}>Insights</Text>
              <Icon name="chevron-right" size={16} color={t.colors.borderStrong} strokeWidth={2.4} />
            </Pressable>
            <Pressable onPress={() => nav.navigate('BoostPromote')} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 }}>
              <Icon name="bolt" size={19} color={t.colors.textMuted} strokeWidth={2} />
              <Text style={{ flex: 1, fontSize: 14.5, fontFamily: t.fonts.bodyMedium, color: t.colors.text }}>Boost & promote</Text>
              <Icon name="chevron-right" size={16} color={t.colors.borderStrong} strokeWidth={2.4} />
            </Pressable>
          </View>
        </View>

        {/* Manage */}
        <View>
          <Text style={sectionLabel}>MANAGE</Text>
          <View style={[cardShell, { overflow: 'hidden' }]}>
            {/* Categories served */}
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 12,
                padding: 14,
                borderBottomWidth: 1,
                borderBottomColor: '#F0F3F1',
              }}>
              <Icon name="grid" size={19} color={t.colors.textMuted} strokeWidth={2} />
              <Text style={{ flex: 1, fontSize: 14.5, fontFamily: t.fonts.bodyMedium, color: t.colors.text }}>
                Categories served
              </Text>
              <Text
                style={{ fontSize: 12.5, color: t.colors.textFaint, maxWidth: 150 }}
                numberOfLines={1}>
                {catNames || 'None'}
              </Text>
            </View>

            {/* Shop timings */}
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 12,
                padding: 14,
                borderBottomWidth: 1,
                borderBottomColor: '#F0F3F1',
              }}>
              <Icon name="clock" size={19} color={t.colors.textMuted} strokeWidth={2} />
              <Text style={{ flex: 1, fontSize: 14.5, fontFamily: t.fonts.bodyMedium, color: t.colors.text }}>
                Shop timings
              </Text>
              <Text style={{ fontSize: 12.5, color: t.colors.textFaint }}>9am–8pm</Text>
            </View>

            {/* Bank & KYC */}
            <Pressable
              onPress={verified ? undefined : () => nav.navigate('Register')}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 }}>
              <Icon name="card" size={19} color={t.colors.textMuted} strokeWidth={2} />
              <Text style={{ flex: 1, fontSize: 14.5, fontFamily: t.fonts.bodyMedium, color: t.colors.text }}>
                Bank &amp; KYC
              </Text>
              {verified ? (
                <Text
                  style={{
                    fontSize: 11,
                    fontFamily: t.fonts.bodyBold,
                    color: kycTone.fg,
                    backgroundColor: kycTone.bg,
                    paddingHorizontal: 9,
                    paddingVertical: 4,
                    borderRadius: 7,
                    overflow: 'hidden',
                  }}>
                  {kyc.label}
                </Text>
              ) : (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Text
                    style={{
                      fontSize: 11,
                      fontFamily: t.fonts.bodyBold,
                      color: kycTone.fg,
                      backgroundColor: kycTone.bg,
                      paddingHorizontal: 9,
                      paddingVertical: 4,
                      borderRadius: 7,
                      overflow: 'hidden',
                    }}>
                    {kyc.label}
                  </Text>
                  <Icon name="chevron-right" size={16} color={t.colors.borderStrong} strokeWidth={2.4} />
                </View>
              )}
            </Pressable>
          </View>
        </View>

        {/* Account actions */}
        <View>
          <Text style={sectionLabel}>ACCOUNT</Text>
          <View style={[cardShell, { overflow: 'hidden' }]}>
            <Pressable
              onPress={() => setMode('customer')}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 }}>
              <Icon name="user" size={19} color={t.colors.textMuted} strokeWidth={2} />
              <Text style={{ flex: 1, fontSize: 14.5, fontFamily: t.fonts.bodyMedium, color: t.colors.text }}>
                Switch to Customer app
              </Text>
              <Icon name="chevron-right" size={16} color={t.colors.borderStrong} strokeWidth={2.4} />
            </Pressable>
          </View>
        </View>

        {/* Log out */}
        <Pressable onPress={signOut} style={{ alignItems: 'center', paddingVertical: 6 }}>
          <Text style={{ fontSize: 14, fontFamily: t.fonts.bodyBold, color: t.colors.danger }}>
            Log out
          </Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}
