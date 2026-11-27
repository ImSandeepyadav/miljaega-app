/**
 * A18 — Chat with shop. Ask about an offer: pinned offer summary, bubbles,
 * quick-reply chips, photo + text input. Reuses the shared ChatView.
 */
import React from 'react';
import { View, Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import { Text, Icon, ChatView } from '../../components';
import { useTheme } from '../../theme';
import type { CustomerStackParamList } from '../../navigation/types';

const QUICK = ['Is it original?', 'Exact model?', 'Photo please', 'Can you do less?'];

export function ChatWithShopScreen({ route }: { route: RouteProp<CustomerStackParamList, 'ChatWithShop'> }) {
  const t = useTheme();
  const nav = useNavigation();
  const insets = useSafeAreaInsets();
  const { threadId, replyId } = route.params ?? {};

  return (
    <ChatView
      threadId={threadId}
      startFromReplyId={replyId}
      mine="customer"
      quickReplies={QUICK}
      header={thread => (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 12,
            paddingHorizontal: 16,
            paddingTop: insets.top + 14,
            paddingBottom: 14,
            backgroundColor: t.colors.surface,
            borderBottomWidth: 1,
            borderBottomColor: t.colors.border,
          }}>
          <Pressable onPress={() => nav.goBack()} hitSlop={8}>
            <Icon name="chevron-left" size={22} color={t.colors.text} strokeWidth={2.2} />
          </Pressable>
          <View
            style={{ width: 38, height: 38, borderRadius: 10, backgroundColor: t.colors.brandSoft, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ fontFamily: t.fonts.displayBold, fontSize: 16, color: t.colors.brand }}>
              {(thread?.shopName ?? 'S').charAt(0)}
            </Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 15, fontFamily: t.fonts.display, color: t.colors.text }}>
              {thread?.shopName ?? 'Shop'}
            </Text>
            <Text style={{ fontSize: 11.5, fontFamily: t.fonts.bodySemiBold, color: t.colors.success }}>● Online</Text>
          </View>
        </View>
      )}
    />
  );
}
