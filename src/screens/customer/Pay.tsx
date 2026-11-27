/**
 * A7 / A7b — Pay. Order summary + amount, the "held safely" seal, and a secure
 * UPI checkout. selectReplyAndCreatePayment → openCheckout → A8 tracking.
 * Commission is NEVER shown (contract: fee is payout-only).
 */
import React, { useEffect, useState } from 'react';
import { View, ScrollView, Pressable, Image, ActivityIndicator } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Text, Icon } from '../../components';
import { useTheme } from '../../theme';
import { api } from '../../api';
import { openCheckout } from '../../payments/checkout';
import { formatMoney, formatKm, formatReadyBy } from '../../utils/format';
import type { ReplyDoc, RequestDoc } from '../../api/types';
import type { CustomerStackParamList } from '../../navigation/types';

type Nav = NativeStackNavigationProp<CustomerStackParamList>;

const UPI_METHODS = [
  { id: 'gpay', letter: 'G', tint: '#1A73E8', name: 'Google Pay' },
  { id: 'phonepe', letter: 'P', tint: '#5F259F', name: 'PhonePe' },
  { id: 'paytm', letter: 'P', tint: '#00BAF2', name: 'Paytm' },
] as const;

export function PayScreen({ route }: { route: RouteProp<CustomerStackParamList, 'Pay'> }) {
  const t = useTheme();
  const nav = useNavigation<Nav>();
  const insets = useSafeAreaInsets();
  const { requestId, replyId } = route.params;
  const [request, setRequest] = useState<RequestDoc | null>(null);
  const [reply, setReply] = useState<ReplyDoc | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [method, setMethod] = useState<string>('gpay');
  const [credits, setCredits] = useState(0);
  const [useCredits, setUseCredits] = useState(false);

  useEffect(() => {
    api.getRequest(requestId).then(setRequest);
    api.getWallet(api.getCurrentUid() ?? '').then(w => setCredits(w.balance));
  }, [requestId]);
  useEffect(
    () => api.streamReplies(requestId, list => setReply(list.find(r => r.id === replyId) ?? null)),
    [requestId, replyId],
  );

  const pay = async () => {
    setBusy(true);
    setError(undefined);
    try {
      const order = await api.selectReplyAndCreatePayment(requestId, replyId);
      await openCheckout({
        keyId: order.keyId,
        razorpayOrderId: order.razorpayOrderId,
        amount: order.amount,
        description: request?.item ?? 'Order',
      });
      const usable = Math.min(credits, reply?.price ?? 0);
      if (useCredits && usable > 0) {
        await api.applyCredits(api.getCurrentUid() ?? '', usable, `Applied on ${request?.item ?? 'order'}`);
      }
      nav.replace('Tracking', { orderId: order.orderId });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Payment was not completed. You have not been charged.');
    } finally {
      setBusy(false);
    }
  };

  if (!reply || !request) {
    return (
      <View style={{ flex: 1, backgroundColor: t.colors.bg, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={t.colors.brand} />
        <Text style={{ marginTop: 12, fontSize: 14, color: t.colors.textMuted }}>Loading order…</Text>
      </View>
    );
  }

  const arrange = reply.type === 'can_arrange';
  const readyBy = formatReadyBy(reply.readyBy);
  const priceText = formatMoney(reply.price);
  const creditsUsable = Math.min(credits, reply.price ?? 0);
  const creditsApplied = useCredits && creditsUsable > 0;
  const toPayText = formatMoney((reply.price ?? 0) - (creditsApplied ? creditsUsable : 0));
  const badgeParts = [
    reply.qualityLabel ? reply.qualityLabel.charAt(0).toUpperCase() + reply.qualityLabel.slice(1) : null,
    arrange ? 'can arrange' : 'in stock',
    'pickup',
  ].filter(Boolean) as string[];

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
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 13, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 14 }}>
          <Pressable onPress={() => nav.goBack()} hitSlop={8}>
            <Icon name="chevron-left" size={22} color={t.colors.text} strokeWidth={2.2} />
          </Pressable>
          <Text style={{ fontSize: 16.5, fontFamily: t.fonts.display, color: t.colors.text }}>Confirm &amp; pay</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 24, gap: 14 }}>
        {/* Part card */}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 13,
            backgroundColor: t.colors.surface,
            borderWidth: 1,
            borderColor: t.colors.border,
            borderRadius: 16,
            padding: 14,
          }}>
          {request.photoUrl ? (
            <Image source={{ uri: request.photoUrl }} style={{ width: 60, height: 60, borderRadius: 12 }} />
          ) : (
            <View
              style={{
                width: 60,
                height: 60,
                borderRadius: 12,
                backgroundColor: t.colors.surfaceAlt,
                borderWidth: 1,
                borderColor: t.colors.border,
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <Icon name="box" size={26} color={t.colors.textFaint} strokeWidth={1.8} />
            </View>
          )}
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 15, fontFamily: t.fonts.bodyBold, color: t.colors.text }} numberOfLines={1}>
              {request.item}
            </Text>
            <Text style={{ fontSize: 13, color: t.colors.textMuted, marginTop: 1 }} numberOfLines={1}>
              {reply.shopName} · {formatKm(reply.shopDistanceKm)}
            </Text>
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
              <View style={{ width: 7, height: 7, borderRadius: 3.5, backgroundColor: t.colors.brand }} />
              <Text style={{ fontSize: 11, fontFamily: t.fonts.bodyBold, color: '#3E4E49' }}>{badgeParts.join(' · ')}</Text>
            </View>
          </View>
        </View>

        {/* Price summary */}
        <View
          style={{
            backgroundColor: t.colors.surface,
            borderWidth: 1,
            borderColor: t.colors.border,
            borderRadius: 16,
            padding: 16,
            gap: 11,
          }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={{ fontSize: 14.5, color: t.colors.textMuted }}>Item total</Text>
            <Text style={{ fontSize: 14.5, fontFamily: t.fonts.bodySemiBold, color: t.colors.text }}>{priceText}</Text>
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={{ fontSize: 14.5, color: t.colors.textMuted }}>Pickup</Text>
            <Text style={{ fontSize: 14.5, fontFamily: t.fonts.bodySemiBold, color: t.colors.success }}>Free</Text>
          </View>
          {credits > 0 ? (
            <Pressable onPress={() => setUseCredits(v => !v)} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <View
                  style={{
                    width: 20,
                    height: 20,
                    borderRadius: 6,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: creditsApplied ? t.colors.brand : t.colors.surface,
                    borderWidth: creditsApplied ? 0 : 2,
                    borderColor: '#D7E0DD',
                  }}>
                  {creditsApplied ? <Icon name="check" size={12} color={t.colors.onBrand} strokeWidth={3.4} /> : null}
                </View>
                <Text style={{ fontSize: 14.5, color: t.colors.textMuted }}>Apply {formatMoney(creditsUsable)} credits</Text>
              </View>
              <Text style={{ fontSize: 14.5, fontFamily: t.fonts.bodySemiBold, color: creditsApplied ? t.colors.success : t.colors.textFaint }}>
                {creditsApplied ? `− ${formatMoney(creditsUsable)}` : formatMoney(creditsUsable)}
              </Text>
            </Pressable>
          ) : null}
          <View style={{ height: 1, backgroundColor: '#EDF1EF' }} />
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={{ fontSize: 15, fontFamily: t.fonts.bodyBold, color: t.colors.text }}>To pay</Text>
            <Text style={{ fontSize: 24, fontFamily: t.fonts.displayBold, color: t.colors.text }}>{toPayText}</Text>
          </View>
        </View>

        {/* Escrow / held-safely banner */}
        <View
          style={{
            flexDirection: 'row',
            gap: 11,
            backgroundColor: t.colors.brandSoft,
            borderWidth: 1,
            borderColor: '#CDE7E0',
            borderRadius: 14,
            paddingHorizontal: 14,
            paddingVertical: 13,
          }}>
          <View style={{ marginTop: 1 }}>
            <Icon name="lock" size={20} color={t.colors.brandDark} strokeWidth={2} />
          </View>
          <Text style={{ flex: 1, fontSize: 12.5, lineHeight: 17.5, color: t.colors.brandDark }}>
            <Text style={{ fontSize: 12.5, fontFamily: t.fonts.bodyBold, color: t.colors.brandDark }}>Payment held safely. </Text>
            Released to the shop only after you collect. Full refund if not delivered
            {readyBy ? ` — ${readyBy.toLowerCase()}` : ''}.
          </Text>
        </View>

        {/* UPI method picker (visual — Razorpay handles the actual selection) */}
        <View>
          <Text
            style={{
              fontSize: 11,
              fontFamily: t.fonts.bodyBold,
              letterSpacing: 0.9,
              color: '#7A8B86',
              marginBottom: 9,
            }}>
            PAY WITH UPI
          </Text>
          <View style={{ gap: 9 }}>
            {UPI_METHODS.map(m => {
              const selected = method === m.id;
              return (
                <Pressable
                  key={m.id}
                  onPress={() => setMethod(m.id)}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 12,
                    backgroundColor: t.colors.surface,
                    borderWidth: selected ? 1.5 : 1,
                    borderColor: selected ? t.colors.brand : t.colors.border,
                    borderRadius: 13,
                    paddingHorizontal: 13,
                    paddingVertical: 12,
                  }}>
                  <View
                    style={{
                      width: 34,
                      height: 34,
                      borderRadius: 9,
                      backgroundColor: m.tint,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}>
                    <Text style={{ fontSize: 15, fontFamily: t.fonts.displayBold, color: '#fff' }}>{m.letter}</Text>
                  </View>
                  <Text
                    style={{
                      flex: 1,
                      fontSize: 14.5,
                      fontFamily: selected ? t.fonts.bodyBold : t.fonts.bodySemiBold,
                      color: t.colors.text,
                    }}>
                    {m.name}
                  </Text>
                  {selected ? (
                    <View
                      style={{
                        width: 20,
                        height: 20,
                        borderRadius: 10,
                        backgroundColor: t.colors.brand,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}>
                      <Icon name="check" size={12} color="#fff" strokeWidth={3.4} />
                    </View>
                  ) : (
                    <View style={{ width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: '#D7E0DD' }} />
                  )}
                </Pressable>
              );
            })}

            {/* Enter UPI ID */}
            <Pressable
              onPress={() => setMethod('upi')}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 12,
                backgroundColor: t.colors.surface,
                borderWidth: method === 'upi' ? 1.5 : 1,
                borderColor: method === 'upi' ? t.colors.brand : t.colors.border,
                borderRadius: 13,
                paddingHorizontal: 13,
                paddingVertical: 12,
              }}>
              <View
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 9,
                  backgroundColor: '#F4F7F6',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                <Icon name="plus" size={18} color={t.colors.textMuted} strokeWidth={2} />
              </View>
              <Text style={{ flex: 1, fontSize: 14.5, fontFamily: t.fonts.bodySemiBold, color: t.colors.textMuted }}>
                Enter UPI ID
              </Text>
              {method === 'upi' ? (
                <View
                  style={{
                    width: 20,
                    height: 20,
                    borderRadius: 10,
                    backgroundColor: t.colors.brand,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}>
                  <Icon name="check" size={12} color="#fff" strokeWidth={3.4} />
                </View>
              ) : (
                <View style={{ width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: '#D7E0DD' }} />
              )}
            </Pressable>
          </View>
        </View>

        {error ? (
          <Text style={{ fontSize: 12.5, color: t.colors.danger, lineHeight: 17 }}>{error}</Text>
        ) : null}
      </ScrollView>

      {/* Footer — protected note + pay button */}
      <View
        style={{
          paddingHorizontal: 16,
          paddingTop: 10,
          paddingBottom: insets.bottom + 14,
          backgroundColor: t.colors.surface,
          borderTopWidth: 1,
          borderTopColor: t.colors.border,
        }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginBottom: 10 }}>
          <Icon name="shield" size={15} color={t.colors.brandDark} strokeWidth={2} />
          <Text style={{ fontSize: 12, fontFamily: t.fonts.bodyBold, color: t.colors.brandDark }}>
            Protected payment · full refund if not delivered
          </Text>
        </View>
        <Pressable
          onPress={pay}
          disabled={busy}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            backgroundColor: t.colors.brand,
            borderRadius: 15,
            paddingVertical: 16,
            opacity: busy ? 0.7 : 1,
            shadowColor: t.colors.brand,
            shadowOpacity: 0.3,
            shadowRadius: 24,
            shadowOffset: { width: 0, height: 10 },
            elevation: 4,
          }}>
          {busy ? (
            <ActivityIndicator color={t.colors.onBrand} />
          ) : (
            <>
              <Icon name="lock" size={17} color={t.colors.onBrand} strokeWidth={2.2} />
              <Text style={{ fontSize: 16.5, fontFamily: t.fonts.display, color: t.colors.onBrand }}>
                Pay {toPayText} safely
              </Text>
            </>
          )}
        </Pressable>
      </View>
    </View>
  );
}
