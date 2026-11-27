/**
 * B13 — Chat with customer. Shop side of A18 in dark-teal chrome: same pinned
 * offer card + bubbles + quick-reply chips + photo + input (shared ChatView).
 */
import React, { useEffect, useState } from 'react';
import { View, Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import { Text, Icon, ChatView } from '../../components';
import { useTheme } from '../../theme';
import { api } from '../../api';
import type { ShopStackParamList } from '../../navigation/types';

const QUICK = ['In stock ✅', 'Sending a photo', 'Best price', 'Ready in 1 hr'];

export function ChatWithCustomerScreen({ route }: { route: RouteProp<ShopStackParamList, 'ChatWithCustomer'> }) {
  const t = useTheme();
  const nav = useNavigation();
  const insets = useSafeAreaInsets();
  const { threadId, shopId } = route.params;
  const [id, setId] = useState(threadId);

  useEffect(() => {
    if (!threadId && shopId) api.getShopThread(shopId).then(r => setId(r.threadId));
  }, [threadId, shopId]);

  return (
    <ChatView
      threadId={id}
      mine="shop"
      quickReplies={QUICK}
      header={() => (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 12,
            paddingHorizontal: 16,
            paddingTop: insets.top + 14,
            paddingBottom: 14,
            backgroundColor: t.colors.brandDark,
          }}>
          <Pressable onPress={() => nav.goBack()} hitSlop={8}>
            <Icon name="chevron-left" size={22} color={t.colors.onBrand} strokeWidth={2.2} />
          </Pressable>
          <View style={{ width: 38, height: 38, borderRadius: 10, backgroundColor: t.colors.accent, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="user" size={19} color="#07231d" strokeWidth={2.2} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 15, fontFamily: t.fonts.display, color: t.colors.onBrand }}>Customer</Text>
            <Text style={{ fontSize: 11.5, fontFamily: t.fonts.bodySemiBold, color: '#9FD3C8' }}>Asking about your offer</Text>
          </View>
        </View>
      )}
    />
  );
}
