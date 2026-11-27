/**
 * A17 — Invoice. Customer receipt for an order. Shows the amount paid only —
 * never the platform commission (contract: fee is payout-only). PDF export later.
 */
import React, { useEffect, useState } from 'react';
import { View, ScrollView, Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import { Text, Icon, Loading } from '../../components';
import { useTheme } from '../../theme';
import { api } from '../../api';
import { formatMoney, formatVehicle } from '../../utils/format';
import type { OrderDoc } from '../../api/types';
import type { CustomerStackParamList } from '../../navigation/types';

export function InvoiceScreen({ route }: { route: RouteProp<CustomerStackParamList, 'Invoice'> }) {
  const t = useTheme();
  const nav = useNavigation();
  const insets = useSafeAreaInsets();
  const [order, setOrder] = useState<OrderDoc | null>(null);
  useEffect(() => {
    api.getOrder(route.params.orderId).then(setOrder);
  }, [route.params.orderId]);

  if (!order) {
    return (
      <View style={{ flex: 1, backgroundColor: t.colors.bg }}>
        <Loading />
      </View>
    );
  }

  const date = new Date(order.createdAt).toLocaleString('en-IN', {
    day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
  });
  const paymentId = order.razorpayPaymentId ?? order.razorpayOrderId;
  const quality = [order.qualityLabel, formatVehicle(order.vehicle)].filter(Boolean).join(' · ');

  return (
    <View style={{ flex: 1, backgroundColor: t.colors.bg }}>
      {/* Header */}
      <View
        style={{
          paddingTop: insets.top,
          backgroundColor: t.colors.surface,
          borderBottomWidth: 1,
          borderBottomColor: t.colors.border,
        }}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 13,
            paddingHorizontal: 16,
            paddingTop: 16,
            paddingBottom: 14,
          }}>
          <Pressable onPress={() => nav.goBack()} hitSlop={8}>
            <Icon name="chevron-left" size={22} color={t.colors.text} strokeWidth={2.2} />
          </Pressable>
          <Text style={{ fontSize: 16.5, fontFamily: t.fonts.display, color: t.colors.text }}>
            Tax invoice
          </Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 20 }}>
        {/* Invoice card */}
        <View
          style={{
            backgroundColor: t.colors.surface,
            borderWidth: 1,
            borderColor: t.colors.border,
            borderRadius: 16,
            paddingHorizontal: 18,
            paddingVertical: 20,
          }}>
          {/* Brand row */}
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              borderBottomWidth: 1,
              borderBottomColor: '#EDF1EF',
              paddingBottom: 14,
            }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <View
                style={{
                  width: 26,
                  height: 26,
                  borderRadius: 7,
                  backgroundColor: t.colors.brand,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                <Icon name="search" size={15} color={t.colors.onBrand} strokeWidth={2.4} />
              </View>
              <Text style={{ fontFamily: t.fonts.displayBold, fontSize: 16, color: t.colors.text }}>
                MilJaega
              </Text>
            </View>
            <Text
              style={{
                fontSize: 11,
                fontFamily: t.fonts.bodyBold,
                color: t.colors.textFaint,
                letterSpacing: 0.6,
              }}>
              TAX INVOICE
            </Text>
          </View>

          {/* Order # + date */}
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              paddingVertical: 12,
            }}>
            <Text style={{ fontSize: 12, color: t.colors.textMuted }}>
              Order #{order.id.slice(-8).toUpperCase()}
            </Text>
            <Text style={{ fontSize: 12, color: t.colors.textMuted }}>{date}</Text>
          </View>

          {/* Shop box */}
          <View style={{ backgroundColor: t.colors.surfaceAlt, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 11 }}>
            <Text style={{ fontSize: 12, fontFamily: t.fonts.bodyBold, color: '#3E4E49', marginBottom: 2 }}>
              {order.shopName}
            </Text>
            <Text style={{ fontSize: 12, color: t.colors.textFaint }}>
              {formatVehicle(order.vehicle)}
            </Text>
          </View>

          {/* Item row */}
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'flex-start',
              paddingTop: 14,
              paddingBottom: 12,
              borderBottomWidth: 1,
              borderBottomColor: '#EDF1EF',
            }}>
            <View style={{ flex: 1, paddingRight: 12 }}>
              <Text style={{ fontSize: 14, fontFamily: t.fonts.bodyBold, color: t.colors.text }}>
                {order.item}
              </Text>
              {!!quality && (
                <View
                  style={{
                    flexDirection: 'row',
                    alignSelf: 'flex-start',
                    alignItems: 'center',
                    gap: 4,
                    backgroundColor: '#F1F5F4',
                    borderWidth: 1,
                    borderColor: '#E2EAE7',
                    paddingHorizontal: 7,
                    paddingVertical: 2,
                    borderRadius: 5,
                    marginTop: 5,
                  }}>
                  <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: t.colors.info }} />
                  <Text style={{ fontSize: 10.5, fontFamily: t.fonts.bodyBold, color: '#3E4E49' }}>
                    {quality}
                  </Text>
                </View>
              )}
            </View>
            <Text style={{ fontFamily: t.fonts.display, fontSize: 15, color: t.colors.text }}>
              {formatMoney(order.amount)}
            </Text>
          </View>

          {/* Breakdown */}
          <View style={{ gap: 8, paddingVertical: 12 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={{ fontSize: 13, color: t.colors.textMuted }}>Payment ID</Text>
              <Text style={{ fontSize: 13, color: t.colors.textMuted }} numberOfLines={1}>
                {paymentId}
              </Text>
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={{ fontSize: 13, color: t.colors.textMuted }}>Vehicle</Text>
              <Text style={{ fontSize: 13, color: t.colors.textMuted }}>{formatVehicle(order.vehicle)}</Text>
            </View>
          </View>

          {/* Total */}
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              borderTopWidth: 1,
              borderTopColor: '#EDF1EF',
              paddingTop: 12,
            }}>
            <Text style={{ fontSize: 14, fontFamily: t.fonts.bodyBold, color: t.colors.text }}>Total paid</Text>
            <Text style={{ fontFamily: t.fonts.displayBold, fontSize: 20, color: t.colors.text }}>
              {formatMoney(order.amount)}
            </Text>
          </View>
        </View>

        {/* Download PDF */}
        <Pressable
          onPress={() => {}}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            backgroundColor: t.colors.brand,
            borderRadius: 14,
            paddingVertical: 15,
            marginTop: 14,
          }}>
          <Icon name="download" size={17} color={t.colors.onBrand} strokeWidth={2} />
          <Text style={{ fontSize: 15, fontFamily: t.fonts.display, color: t.colors.onBrand }}>
            Download PDF
          </Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}
