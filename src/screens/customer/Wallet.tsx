/**
 * A22 — Wallet & MilJaega credits. Balance card, how-credits-work line, and the
 * transaction list (earn / refund / spend).
 */
import React, { useEffect, useState } from 'react';
import { View, ScrollView } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Text, Icon, ScreenHeader, Gradient, Loading } from '../../components';
import { useTheme } from '../../theme';
import { api } from '../../api';
import { formatMoney } from '../../utils/format';
import type { WalletDoc, WalletTransaction } from '../../api/types';

const fmtDate = (ms: number) => new Date(ms).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });

function txStyle(t: WalletTransaction): { icon: string; bg: string; fg: string; positive: boolean } {
  if (t.type === 'spend') return { icon: 'bag', bg: '#F4F7F6', fg: '#5C6B67', positive: false };
  if (t.type === 'refund') return { icon: 'refresh', bg: '#E7EFFB', fg: '#3B7DD8', positive: true };
  return { icon: 'gift', bg: '#E1F1E7', fg: '#167C4A', positive: true };
}

export function WalletScreen() {
  const t = useTheme();
  const nav = useNavigation();
  const [wallet, setWallet] = useState<WalletDoc | null>(null);

  useEffect(() => {
    api.getWallet(api.getCurrentUid() ?? '').then(setWallet);
  }, []);

  return (
    <View style={{ flex: 1, backgroundColor: t.colors.bg }}>
      <ScreenHeader title="Wallet" onBack={() => nav.goBack()} />
      {!wallet ? (
        <Loading />
      ) : (
        <ScrollView contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 24 }}>
          <Gradient colors={[t.colors.brand, t.colors.brandDark]} radius={18}>
            <View style={{ padding: 20 }}>
              <Text style={{ fontSize: 12.5, fontFamily: t.fonts.bodySemiBold, color: '#BFE4DC' }}>MilJaega credits</Text>
              <Text style={{ fontFamily: t.fonts.displayBold, fontSize: 38, color: t.colors.onBrand, marginTop: 4 }}>{formatMoney(wallet.balance)}</Text>
              <Text style={{ fontSize: 12.5, color: '#BFE4DC', marginTop: 4 }}>Auto-applied at checkout — 1 credit = ₹1</Text>
            </View>
          </Gradient>

          <Text style={{ fontSize: 11, fontFamily: t.fonts.bodyBold, letterSpacing: 0.8, color: '#7A8B86', textTransform: 'uppercase' }}>Recent</Text>

          <View style={{ backgroundColor: t.colors.surface, borderWidth: 1, borderColor: t.colors.border, borderRadius: 14, overflow: 'hidden' }}>
            {wallet.transactions.map((tx, i) => {
              const st = txStyle(tx);
              return (
                <View
                  key={tx.id}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 12,
                    paddingVertical: 13,
                    paddingHorizontal: 14,
                    borderBottomWidth: i < wallet.transactions.length - 1 ? 1 : 0,
                    borderBottomColor: '#F0F3F1',
                  }}>
                  <View style={{ width: 34, height: 34, borderRadius: 9, backgroundColor: st.bg, alignItems: 'center', justifyContent: 'center' }}>
                    <Icon name={st.icon} size={17} color={st.fg} strokeWidth={2} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 14, fontFamily: t.fonts.bodySemiBold, color: t.colors.text }} numberOfLines={1}>{tx.note}</Text>
                    <Text style={{ fontSize: 12, color: t.colors.textFaint, marginTop: 1 }}>{fmtDate(tx.at)}</Text>
                  </View>
                  <Text style={{ fontSize: 14, fontFamily: t.fonts.bodyBold, color: st.positive ? t.colors.success : t.colors.textMuted }}>
                    {st.positive ? '+' : '−'}{formatMoney(tx.amount)}
                  </Text>
                </View>
              );
            })}
          </View>
        </ScrollView>
      )}
    </View>
  );
}
