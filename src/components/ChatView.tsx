/**
 * ChatView — the shared 1:1 chat body used by A18 (customer) and B13 (shop):
 * pinned offer bar, message bubbles, quick-reply chips, photo + text input.
 * Each screen supplies its own header (identity/chrome differs by side).
 */
import React, { useEffect, useRef, useState } from 'react';
import { View, ScrollView, Pressable, TextInput, Image } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme';
import { Text } from './Text';
import { Icon } from './Icon';
import { api } from '../api';
import { formatMoney, formatReadyBy } from '../utils/format';
import type { ChatThread } from '../api/types';

interface Props {
  threadId?: string;
  startFromReplyId?: string;
  /** Which side "I" am — my bubbles sit on the right. */
  mine: 'customer' | 'shop';
  quickReplies: string[];
  header: (thread: ChatThread | null) => React.ReactNode;
}

export function ChatView({ threadId, startFromReplyId, mine, quickReplies, header }: Props) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const [id, setId] = useState<string | undefined>(threadId);
  const [thread, setThread] = useState<ChatThread | null>(null);
  const [text, setText] = useState('');
  const scroller = useRef<ScrollView>(null);

  useEffect(() => {
    if (threadId) { setId(threadId); return; }
    if (startFromReplyId) api.startChatFromReply(startFromReplyId).then(r => setId(r.threadId));
  }, [threadId, startFromReplyId]);

  useEffect(() => {
    if (!id) return;
    return api.streamChatThread(id, setThread);
  }, [id]);

  const send = (body: string) => {
    const value = body.trim();
    if (!value || !id) return;
    setText('');
    api.sendChatMessage(id, { from: mine, text: value });
  };

  const offer = thread?.offer;

  return (
    <View style={{ flex: 1, backgroundColor: t.colors.bg }}>
      {header(thread)}

      {offer ? (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 11,
            paddingVertical: 12,
            paddingHorizontal: 16,
            backgroundColor: t.colors.surfaceAlt,
            borderBottomWidth: 1,
            borderBottomColor: t.colors.border,
          }}>
          <View style={{ width: 44, height: 44, borderRadius: 10, backgroundColor: t.colors.brandSoft }} />
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 13.5, fontFamily: t.fonts.bodyBold, color: t.colors.text }}>{offer.item}</Text>
            <Text style={{ fontSize: 12, color: t.colors.textMuted, marginTop: 1 }}>
              {[offer.price != null ? formatMoney(offer.price) : null, formatReadyBy(offer.readyBy) || 'in stock']
                .filter(Boolean)
                .join(' · ')}
            </Text>
          </View>
          <View style={{ backgroundColor: t.colors.brandSoft, borderRadius: 6, paddingVertical: 4, paddingHorizontal: 8 }}>
            <Text style={{ fontSize: 10.5, fontFamily: t.fonts.bodyBold, color: t.colors.brand }}>Offer</Text>
          </View>
        </View>
      ) : null}

      <ScrollView
        ref={scroller}
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: 16, gap: 10 }}
        onContentSizeChange={() => scroller.current?.scrollToEnd({ animated: true })}>
        <View style={{ alignSelf: 'center', backgroundColor: '#EAF0EE', borderRadius: 10, paddingVertical: 3, paddingHorizontal: 10 }}>
          <Text style={{ fontSize: 11, color: t.colors.textFaint }}>Today</Text>
        </View>
        {(thread?.messages ?? []).map(m => {
          const isMine = m.from === mine;
          if (m.imageUrl) {
            return (
              <View
                key={m.id}
                style={{
                  alignSelf: isMine ? 'flex-end' : 'flex-start',
                  width: '60%',
                  backgroundColor: t.colors.surface,
                  borderWidth: 1,
                  borderColor: t.colors.border,
                  borderRadius: 14,
                  padding: 6,
                }}>
                <Image source={{ uri: m.imageUrl }} style={{ width: '100%', height: 110, borderRadius: 10 }} resizeMode="cover" />
              </View>
            );
          }
          return (
            <View
              key={m.id}
              style={{
                alignSelf: isMine ? 'flex-end' : 'flex-start',
                maxWidth: '80%',
                backgroundColor: isMine ? t.colors.brand : t.colors.surface,
                borderWidth: isMine ? 0 : 1,
                borderColor: t.colors.border,
                borderRadius: 14,
                borderTopRightRadius: isMine ? 14 : 14,
                borderBottomRightRadius: isMine ? 4 : 14,
                borderBottomLeftRadius: isMine ? 14 : 4,
                paddingVertical: 10,
                paddingHorizontal: 13,
              }}>
              <Text style={{ fontSize: 13.5, lineHeight: 19, color: isMine ? t.colors.onBrand : t.colors.text }}>
                {m.text}
              </Text>
            </View>
          );
        })}
      </ScrollView>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ maxHeight: 46, backgroundColor: t.colors.surface, borderTopWidth: 1, borderTopColor: t.colors.border }}
        contentContainerStyle={{ gap: 7, paddingHorizontal: 14, paddingTop: 10, paddingBottom: 6 }}>
        {quickReplies.map(q => (
          <Pressable
            key={q}
            onPress={() => send(q)}
            style={{ borderWidth: 1, borderColor: t.colors.brandSoft, borderRadius: 16, paddingVertical: 6, paddingHorizontal: 12, backgroundColor: t.colors.surface }}>
            <Text style={{ fontSize: 12, fontFamily: t.fonts.bodySemiBold, color: t.colors.brand }}>{q}</Text>
          </Pressable>
        ))}
      </ScrollView>

      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 10,
          backgroundColor: t.colors.surface,
          paddingTop: 6,
          paddingHorizontal: 14,
          paddingBottom: insets.bottom + 12,
        }}>
        <Pressable
          onPress={() => id && api.sendChatMessage(id, { from: mine, imageUrl: 'https://mock/photo.jpg' })}
          style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: t.colors.surfaceAlt, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="camera" size={19} color={t.colors.brand} strokeWidth={2} />
        </Pressable>
        <View
          style={{
            flex: 1,
            backgroundColor: t.colors.surfaceAlt,
            borderWidth: 1,
            borderColor: t.colors.border,
            borderRadius: 22,
            paddingHorizontal: 15,
            height: 42,
            justifyContent: 'center',
          }}>
          <TextInput
            value={text}
            onChangeText={setText}
            onSubmitEditing={() => send(text)}
            placeholder="Message…"
            placeholderTextColor={t.colors.textFaint}
            returnKeyType="send"
            style={[t.type.bodyLg, { color: t.colors.text, padding: 0 }]}
          />
        </View>
        <Pressable
          onPress={() => send(text)}
          style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: t.colors.brand, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="send" size={18} color={t.colors.onBrand} strokeWidth={2} />
        </Pressable>
      </View>
    </View>
  );
}
