/**
 * A21 — Report an issue (dispute). What went wrong + description + multi-photo
 * evidence + desired outcome, with a "payment still safely held" reassurance.
 */
import React, { useState } from 'react';
import { View, ScrollView, Pressable, TextInput, Image } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { launchImageLibrary } from 'react-native-image-picker';
import type { RouteProp } from '@react-navigation/native';
import { Text, Icon, ScreenHeader } from '../../components';
import { useTheme } from '../../theme';
import { api } from '../../api';
import type { CustomerStackParamList } from '../../navigation/types';

const CATEGORIES = ['Wrong item', 'Damaged', 'Not as described', 'Never received', 'Other'];

export function ReportIssueScreen({ route }: { route: RouteProp<CustomerStackParamList, 'ReportIssue'> }) {
  const t = useTheme();
  const nav = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const { orderId } = route.params;
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [description, setDescription] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);
  const [outcome, setOutcome] = useState<'refund' | 'replacement'>('refund');
  const [busy, setBusy] = useState(false);

  const addPhoto = () => {
    launchImageLibrary({ mediaType: 'photo' }, res => {
      const uri = res.assets?.[0]?.uri;
      if (uri) setPhotos(p => [...p, uri]);
    });
  };

  const submit = async () => {
    if (busy) return;
    setBusy(true);
    await api.raiseDispute(orderId, category, description.trim() || undefined, {
      reasonCategory: category,
      photos,
      desiredOutcome: outcome,
    });
    nav.replace('RefundStatus', { orderId });
  };

  const Label = ({ children }: { children: React.ReactNode }) => (
    <Text style={{ fontSize: 11, fontFamily: t.fonts.bodyBold, letterSpacing: 0.8, color: '#7A8B86', marginBottom: 8, textTransform: 'uppercase' }}>{children}</Text>
  );

  return (
    <View style={{ flex: 1, backgroundColor: t.colors.bg }}>
      <ScreenHeader title="Report an issue" onBack={() => nav.goBack()} />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 24 }} keyboardShouldPersistTaps="handled">
        {/* reassurance */}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 11, backgroundColor: t.colors.brandSoft, borderWidth: 1, borderColor: '#CDE7E0', borderRadius: 14, padding: 13 }}>
          <Icon name="lock" size={18} color={t.colors.brandDark} strokeWidth={2} />
          <Text style={{ flex: 1, fontSize: 12.5, lineHeight: 17, color: t.colors.brandDark }}>
            Your payment is <Text style={{ fontFamily: t.fonts.bodyBold }}>still safely held</Text> while we resolve this.
          </Text>
        </View>

        {/* category */}
        <View>
          <Label>What went wrong?</Label>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {CATEGORIES.map(c => {
              const on = c === category;
              return (
                <Pressable
                  key={c}
                  onPress={() => setCategory(c)}
                  style={{ borderRadius: 20, paddingVertical: 8, paddingHorizontal: 13, backgroundColor: on ? t.colors.brand : t.colors.surface, borderWidth: on ? 0 : 1, borderColor: t.colors.border }}>
                  <Text style={{ fontSize: 13, fontFamily: on ? t.fonts.bodyBold : t.fonts.bodySemiBold, color: on ? t.colors.onBrand : '#3E4E49' }}>{c}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* description */}
        <View>
          <Label>Describe it</Label>
          <View style={{ backgroundColor: t.colors.surface, borderWidth: 1, borderColor: t.colors.border, borderRadius: 13, padding: 13, minHeight: 72 }}>
            <TextInput
              value={description}
              onChangeText={setDescription}
              placeholder="Tell us what happened…"
              placeholderTextColor={t.colors.textFaint}
              multiline
              style={[t.type.body, { color: t.colors.text, padding: 0, textAlignVertical: 'top' }]}
            />
          </View>
        </View>

        {/* photo evidence */}
        <View>
          <Label>Photo evidence</Label>
          <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
            {photos.map((uri, i) => (
              <Image key={i} source={{ uri }} style={{ width: 78, height: 78, borderRadius: 12 }} resizeMode="cover" />
            ))}
            <Pressable
              onPress={addPhoto}
              style={{ width: 78, height: 78, borderRadius: 12, borderWidth: 1, borderColor: '#CBD8D3', borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="plus" size={22} color={t.colors.brand} strokeWidth={2.2} />
            </Pressable>
          </View>
        </View>

        {/* desired outcome */}
        <View>
          <Label>Desired outcome</Label>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {(['refund', 'replacement'] as const).map(o => {
              const on = o === outcome;
              return (
                <Pressable
                  key={o}
                  onPress={() => setOutcome(o)}
                  style={{ flex: 1, alignItems: 'center', paddingVertical: 11, borderRadius: 11, backgroundColor: on ? t.colors.brand : t.colors.surface, borderWidth: on ? 0 : 1, borderColor: t.colors.border }}>
                  <Text style={{ fontSize: 13.5, fontFamily: on ? t.fonts.bodyBold : t.fonts.bodySemiBold, color: on ? t.colors.onBrand : t.colors.textMuted }}>
                    {o === 'refund' ? 'Refund' : 'Replacement'}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </ScrollView>

      <View style={{ paddingTop: 12, paddingHorizontal: 16, paddingBottom: insets.bottom + 14, backgroundColor: t.colors.surface, borderTopWidth: 1, borderTopColor: t.colors.border }}>
        <Pressable onPress={submit} disabled={busy} style={{ backgroundColor: t.colors.brand, borderRadius: 15, paddingVertical: 16, alignItems: 'center', opacity: busy ? 0.6 : 1 }}>
          <Text style={{ fontSize: 16.5, fontFamily: t.fonts.display, color: t.colors.onBrand }}>Submit dispute</Text>
        </Pressable>
      </View>
    </View>
  );
}
