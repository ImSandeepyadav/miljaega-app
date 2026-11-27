/**
 * B8 — Earnings. Released payouts (after 6%) vs held, plus recent completed
 * orders. Derived from ⚡streamShopOrders.
 */
import React, { useEffect, useMemo, useState } from 'react';
import { View, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text, Icon, EmptyState, Loading } from '../../components';
import { useTheme } from '../../theme';
import { useShop } from '../../store/shop';
import { api } from '../../api';
import { formatMoney } from '../../utils/format';
import type { OrderDoc } from '../../api/types';

function payoutDate(millis: number): string {
  return new Date(millis).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

export function EarningsScreen() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { shop } = useShop();
  const [orders, setOrders] = useState<OrderDoc[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!shop) return;
    return api.streamShopOrders(shop.id, o => {
      setOrders(o);
      setLoading(false);
    });
  }, [shop]);

  const { released, held, completed } = useMemo(() => {
    let r = 0, h = 0;
    const done: OrderDoc[] = [];
    for (const o of orders) {
      if (o.escrowState === 'released' || o.status === 'COMPLETED') {
        r += o.shopPayout;
        done.push(o);
      } else if (o.escrowState === 'held' && !['CANCELLED', 'REFUNDED'].includes(o.status)) {
        h += o.shopPayout;
      }
    }
    return { released: r, held: h, completed: done };
  }, [orders]);

  if (loading) {
    return (
      <View style={{ flex: 1, backgroundColor: t.colors.bg }}>
        <Loading />
      </View>
    );
  }

  const kycVerified = shop?.kycStatus === 'verified';

  return (
    <View style={{ flex: 1, backgroundColor: t.colors.bg }}>
      {/* Teal balance header */}
      <View
        style={{
          backgroundColor: t.colors.brandDark,
          paddingTop: insets.top + 18,
          paddingHorizontal: 16,
          paddingBottom: 20,
        }}>
        <Text style={{ fontSize: 12.5, fontFamily: t.fonts.bodySemiBold, color: '#9FD3C8' }}>
          Available balance
        </Text>
        <Text
          style={{
            fontFamily: t.fonts.displayBold,
            fontSize: 38,
            letterSpacing: -0.8,
            color: t.colors.onBrand,
            marginTop: 4,
          }}>
          {formatMoney(released)}
        </Text>
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
          <View
            style={{
              flex: 1,
              backgroundColor: t.colors.accent,
              borderRadius: 12,
              paddingVertical: 12,
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            <Text style={{ fontSize: 14, fontFamily: t.fonts.bodyBold, color: '#07231D' }}>
              Withdraw to bank
            </Text>
          </View>
          <View
            style={{
              backgroundColor: 'rgba(255,255,255,0.1)',
              borderRadius: 12,
              paddingVertical: 12,
              paddingHorizontal: 14,
              justifyContent: 'center',
            }}>
            <Text style={{ fontSize: 13, fontFamily: t.fonts.bodyBold, color: '#CFE7E1' }}>
              {formatMoney(held)} settling
            </Text>
          </View>
        </View>
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: insets.bottom + 24 }}>
        {/* KYC status banner */}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 10,
            backgroundColor: t.colors.brandSoft,
            borderWidth: 1,
            borderColor: '#CDE7E0',
            borderRadius: 12,
            paddingVertical: 11,
            paddingHorizontal: 13,
          }}>
          <Icon name="check-circle" size={17} color={t.colors.brandDark} strokeWidth={2} />
          <Text
            style={{ flex: 1, fontSize: 12.5, fontFamily: t.fonts.bodyBold, color: t.colors.brandDark }}>
            {kycVerified ? 'KYC verified' : 'KYC pending'}
          </Text>
          <Text style={{ fontSize: 12, fontFamily: t.fonts.body, color: '#3A756A' }}>
            {kycVerified ? 'Fast payouts on' : 'Verify to withdraw'}
          </Text>
        </View>

        {/* Recent payouts */}
        <Text
          style={{
            fontSize: 11,
            fontFamily: t.fonts.bodyBold,
            letterSpacing: 0.9,
            color: '#7A8B86',
            marginTop: 4,
          }}>
          RECENT PAYOUTS
        </Text>

        {completed.length === 0 ? (
          <EmptyState glyph="💰" title="No payouts yet" message="Completed orders and their payouts show here." />
        ) : (
          <View
            style={{
              backgroundColor: t.colors.surface,
              borderWidth: 1,
              borderColor: t.colors.border,
              borderRadius: 14,
              overflow: 'hidden',
            }}>
            {completed.map((o, i) => (
              <View
                key={o.id}
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  paddingVertical: 13,
                  paddingHorizontal: 14,
                  borderTopWidth: i > 0 ? 1 : 0,
                  borderTopColor: '#F0F3F1',
                }}>
                <View style={{ flex: 1, paddingRight: 12 }}>
                  <Text style={{ fontSize: 14, fontFamily: t.fonts.bodyBold, color: t.colors.text }} numberOfLines={1}>
                    {o.item}
                  </Text>
                  <Text style={{ fontSize: 12, fontFamily: t.fonts.body, color: t.colors.textFaint, marginTop: 2 }}>
                    {`#${o.id.slice(-6).toUpperCase()} · ${payoutDate(o.updatedAt)}`}
                  </Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={{ fontSize: 15, fontFamily: t.fonts.display, color: t.colors.text }}>
                    {formatMoney(o.shopPayout)}
                  </Text>
                  <Text style={{ fontSize: 11, fontFamily: t.fonts.body, color: t.colors.textFaint, marginTop: 2 }}>
                    {`${formatMoney(o.amount)} − ${o.commissionPct}%`}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}
