/**
 * A23 — Refer & earn. "Give ₹100, get ₹100" hero, referral code + Share, and the
 * invited-friends list with status (Joined / First order pending / Reward credited).
 */
import React, { useEffect, useState } from 'react';
import { View, ScrollView, Pressable, Share } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Text, Icon, ScreenHeader, Loading } from '../../components';
import { useTheme } from '../../theme';
import { api } from '../../api';
import { formatMoney } from '../../utils/format';
import type { ReferralDoc, ReferralInvite } from '../../api/types';

const STATUS: Record<ReferralInvite['status'], { label: string; fg: string; bg: string }> = {
  rewarded: { label: 'Reward credited', fg: '#167C4A', bg: '#E1F1E7' },
  first_order: { label: 'First order pending', fg: '#B0771A', bg: '#FBEFD8' },
  joined: { label: 'Joined', fg: '#6D7A76', bg: '#EEF2F1' },
};
const AVATAR_BG = ['#3B7DD8', '#E0A32B', '#7C8B86'];

export function ReferEarnScreen() {
  const t = useTheme();
  const nav = useNavigation();
  const [ref, setRef] = useState<ReferralDoc | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    api.getReferral(api.getCurrentUid() ?? '').then(setRef);
  }, []);

  const share = () => {
    if (!ref) return;
    Share.share({ message: `Get ${formatMoney(ref.reward)} off your first MilJaega order with my code ${ref.code}` });
  };

  return (
    <View style={{ flex: 1, backgroundColor: t.colors.bg }}>
      <ScreenHeader title="Refer & earn" onBack={() => nav.goBack()} />
      {!ref ? (
        <Loading />
      ) : (
        <ScrollView contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 24 }}>
          {/* hero */}
          <View style={{ alignItems: 'center' }}>
            <View style={{ width: 80, height: 80, borderRadius: 24, backgroundColor: t.colors.brandSoft, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="gift" size={40} color={t.colors.brand} strokeWidth={1.8} />
            </View>
            <Text style={{ fontFamily: t.fonts.displayBold, fontSize: 24, color: t.colors.text, marginTop: 16 }}>
              Give {formatMoney(ref.reward)}, get {formatMoney(ref.reward)}
            </Text>
            <Text style={{ fontSize: 13.5, color: t.colors.textMuted, marginTop: 6, textAlign: 'center', lineHeight: 19, maxWidth: 290 }}>
              Friend gets {formatMoney(ref.reward)} off their first order. You get {formatMoney(ref.reward)} credits when they complete it.
            </Text>
          </View>

          {/* code */}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: t.colors.surface, borderWidth: 1, borderColor: t.colors.brand, borderStyle: 'dashed', borderRadius: 14, padding: 14 }}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 11, fontFamily: t.fonts.bodySemiBold, color: t.colors.textFaint }}>Your code</Text>
              <Text style={{ fontFamily: t.fonts.displayBold, fontSize: 20, color: t.colors.brand, letterSpacing: 1.4 }}>{ref.code}</Text>
            </View>
            <Pressable onPress={() => setCopied(true)} style={{ backgroundColor: t.colors.brandSoft, borderRadius: 10, paddingVertical: 9, paddingHorizontal: 14 }}>
              <Text style={{ fontSize: 13, fontFamily: t.fonts.bodyBold, color: t.colors.brand }}>{copied ? 'Copied' : 'Copy'}</Text>
            </Pressable>
          </View>

          {/* share */}
          <Pressable onPress={share} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: t.colors.brand, borderRadius: 14, paddingVertical: 15 }}>
            <Icon name="share" size={18} color={t.colors.onBrand} strokeWidth={2} />
            <Text style={{ fontSize: 15, fontFamily: t.fonts.display, color: t.colors.onBrand }}>Share invite</Text>
          </Pressable>

          <Text style={{ fontSize: 11, fontFamily: t.fonts.bodyBold, letterSpacing: 0.8, color: '#7A8B86', textTransform: 'uppercase' }}>Invited friends</Text>

          <View style={{ backgroundColor: t.colors.surface, borderWidth: 1, borderColor: t.colors.border, borderRadius: 14, overflow: 'hidden' }}>
            {ref.invited.map((inv, i) => {
              const st = STATUS[inv.status];
              return (
                <View key={inv.name} style={{ flexDirection: 'row', alignItems: 'center', gap: 11, paddingVertical: 12, paddingHorizontal: 14, borderBottomWidth: i < ref.invited.length - 1 ? 1 : 0, borderBottomColor: '#F0F3F1' }}>
                  <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: AVATAR_BG[i % AVATAR_BG.length], alignItems: 'center', justifyContent: 'center' }}>
                    <Text style={{ fontFamily: t.fonts.bodyBold, fontSize: 13, color: t.colors.onBrand }}>{inv.name.charAt(0)}</Text>
                  </View>
                  <Text style={{ flex: 1, fontSize: 14, fontFamily: t.fonts.bodySemiBold, color: t.colors.text }}>{inv.name}</Text>
                  <View style={{ backgroundColor: st.bg, borderRadius: 7, paddingVertical: 4, paddingHorizontal: 9 }}>
                    <Text style={{ fontSize: 11, fontFamily: t.fonts.bodyBold, color: st.fg }}>{st.label}</Text>
                  </View>
                </View>
              );
            })}
          </View>
        </ScrollView>
      )}
    </View>
  );
}
