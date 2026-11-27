/**
 * A12 — Order detail. Full order view with timeline, plus Track and Reorder
 * (reorder → createRequest prefilled from the original request).
 */
import React, { useEffect, useState } from 'react';
import { View, ScrollView, Pressable, Image } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, type NavigationProp, type RouteProp } from '@react-navigation/native';
import { Screen, Text, Icon, Loading } from '../../components';
import { useTheme } from '../../theme';
import { api } from '../../api';
import { formatMoney, formatVehicle } from '../../utils/format';
import type { OrderDoc, OrderStatus, RequestDoc } from '../../api/types';
import type { CustomerStackParamList } from '../../navigation/types';

type Nav = NavigationProp<CustomerStackParamList>;

const STATUS_LABEL: Record<OrderStatus, string> = {
  AWAITING_PAYMENT: 'Awaiting payment',
  PAID_HELD: 'Paid',
  SOURCING: 'Sourcing',
  ARRIVED: 'Arrived',
  READY: 'Ready',
  COLLECTED: 'Collected',
  COMPLETED: 'Completed',
  PAYMENT_FAILED: 'Payment failed',
  CANCELLED: 'Cancelled',
  DISPUTED: 'Disputed',
  REFUNDED: 'Refunded',
};

export function OrderDetailScreen({ route }: { route: RouteProp<CustomerStackParamList, 'OrderDetail'> }) {
  const t = useTheme();
  const nav = useNavigation<Nav>();
  const insets = useSafeAreaInsets();
  const { orderId } = route.params;
  const [order, setOrder] = useState<OrderDoc | null>(null);
  const [request, setRequest] = useState<RequestDoc | null>(null);

  useEffect(() => api.streamOrder(orderId, setOrder), [orderId]);
  useEffect(() => {
    if (order?.requestId) api.getRequest(order.requestId).then(setRequest);
  }, [order?.requestId]);

  if (!order) {
    return (
      <Screen>
        <Loading />
      </Screen>
    );
  }

  const reorder = () =>
    nav.navigate('CreateRequest', { item: order.item, categoryId: request?.categoryId });

  const date = (ms: number) =>
    new Date(ms).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  const shortDate = (ms: number) =>
    new Date(ms).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });

  const cardStyle = {
    backgroundColor: t.colors.surface,
    borderWidth: 1,
    borderColor: t.colors.border,
    borderRadius: 16,
    padding: 16,
  } as const;

  // Action row (Track / Receipt) — icon + label + chevron.
  const ActionRow = ({ icon, label, onPress }: { icon: string; label: string; onPress: () => void }) => (
    <Pressable
      onPress={onPress}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 11,
        backgroundColor: t.colors.surface,
        borderWidth: 1,
        borderColor: t.colors.border,
        borderRadius: 14,
        padding: 14,
      }}>
      <Icon name={icon} size={19} color={t.colors.brand} strokeWidth={2} />
      <Text style={{ flex: 1, fontSize: 14, fontFamily: t.fonts.bodySemiBold, color: t.colors.text }}>
        {label}
      </Text>
      <Icon name="chevron-right" size={16} color={t.colors.borderStrong} strokeWidth={2.4} />
    </Pressable>
  );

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
          <View style={{ flex: 1 }}>
            <Text
              style={{ fontSize: 16.5, fontFamily: t.fonts.display, color: t.colors.text }}
              numberOfLines={1}>
              Order #{order.id.slice(-8).toUpperCase()}
            </Text>
            <Text style={{ fontSize: 12, color: t.colors.textFaint, marginTop: 2 }}>
              {shortDate(order.createdAt)} · {STATUS_LABEL[order.status]}
            </Text>
          </View>
          <View
            style={{
              backgroundColor: '#EEF2F1',
              borderRadius: 7,
              paddingHorizontal: 9,
              paddingVertical: 5,
            }}>
            <Text style={{ fontSize: 11, fontFamily: t.fonts.bodyBold, color: '#6D7A76' }}>
              {STATUS_LABEL[order.status]}
            </Text>
          </View>
        </View>
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 20, gap: 14 }}>
        {/* Part card */}
        <View style={{ ...cardStyle, flexDirection: 'row', gap: 13, alignItems: 'center' }}>
          {request?.photoUrl ? (
            <Image source={{ uri: request.photoUrl }} style={{ width: 58, height: 58, borderRadius: 12 }} />
          ) : (
            <View
              style={{
                width: 58,
                height: 58,
                borderRadius: 12,
                backgroundColor: t.colors.surfaceAlt,
                borderWidth: 1,
                borderColor: t.colors.border,
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <Icon name="box" size={26} color={t.colors.textFaint} strokeWidth={2} />
            </View>
          )}
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 15, fontFamily: t.fonts.bodyBold, color: t.colors.text }}>
              {order.item}
            </Text>
            <Text style={{ fontSize: 12.5, color: t.colors.textMuted, marginTop: 2 }}>
              {formatVehicle(order.vehicle)}
            </Text>
            {order.qualityLabel ? (
              <View
                style={{
                  flexDirection: 'row',
                  alignSelf: 'flex-start',
                  alignItems: 'center',
                  gap: 5,
                  marginTop: 6,
                  backgroundColor: '#F1F5F4',
                  borderWidth: 1,
                  borderColor: '#E2EAE7',
                  paddingHorizontal: 8,
                  paddingVertical: 3,
                  borderRadius: 6,
                }}>
                <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: t.colors.info }} />
                <Text style={{ fontSize: 11, fontFamily: t.fonts.bodyBold, color: '#3E4E49' }}>
                  {order.qualityLabel.toUpperCase()}
                </Text>
              </View>
            ) : null}
          </View>
        </View>

        {/* Details card */}
        <View style={{ ...cardStyle, gap: 10 }}>
          <DetailRow t={t} label="Shop" value={order.shopName} />
          <DetailRow t={t} label="Ordered" value={date(order.createdAt)} />
          {order.timeline.map((e, i) => (
            <DetailRow key={`${e.state}-${i}`} t={t} label={STATUS_LABEL[e.state]} value={date(e.at)} />
          ))}
          <View style={{ height: 1, backgroundColor: '#EDF1EF' }} />
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={{ fontSize: 15, fontFamily: t.fonts.bodyBold, color: t.colors.text }}>Paid</Text>
            <Text style={{ fontSize: 20, fontFamily: t.fonts.display, color: t.colors.text }}>
              {formatMoney(order.amount)}
            </Text>
          </View>
        </View>

        {/* Actions */}
        <ActionRow icon="pin" label="Track order" onPress={() => nav.navigate('Tracking', { orderId })} />
        <ActionRow icon="file" label="Download receipt" onPress={() => nav.navigate('Invoice', { orderId })} />
        <ActionRow
          icon="refresh"
          label="Set up repeat"
          onPress={() =>
            nav.navigate('SetupSubscription', { shopId: order.shopId, shopName: order.shopName, item: order.item, orderId })
          }
        />
      </ScrollView>

      {/* Footer — re-order */}
      <View
        style={{
          paddingHorizontal: 16,
          paddingTop: 12,
          paddingBottom: 14 + insets.bottom,
          backgroundColor: t.colors.surface,
          borderTopWidth: 1,
          borderTopColor: t.colors.border,
        }}>
        <Pressable
          onPress={reorder}
          style={{
            borderWidth: 1.5,
            borderColor: t.colors.brand,
            borderRadius: 15,
            paddingVertical: 15,
            alignItems: 'center',
          }}>
          <Text style={{ fontSize: 15.5, fontFamily: t.fonts.display, color: t.colors.brand }}>
            Order it again
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

function DetailRow({ t, label, value }: { t: ReturnType<typeof useTheme>; label: string; value: string }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
      <Text style={{ fontSize: 13.5, color: t.colors.textMuted }}>{label}</Text>
      <Text
        style={{ fontSize: 13.5, fontFamily: t.fonts.bodySemiBold, color: t.colors.text, flexShrink: 1, textAlign: 'right' }}>
        {value}
      </Text>
    </View>
  );
}
