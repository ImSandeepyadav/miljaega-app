/**
 * A13 — Profile + My Garage. Shows the user, editable name/area (createProfile
 * upserts), the GarageManager (vehicle CRUD), and app actions.
 */
import React, { useEffect, useState } from 'react';
import { View, ScrollView, Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, type NavigationProp } from '@react-navigation/native';
import { Text, Icon, Button, TextField, GarageManager } from '../../components';
import { useTheme } from '../../theme';
import { useSession } from '../../store/session';
import { api } from '../../api';
import type { UserDoc } from '../../api/types';
import type { CustomerStackParamList } from '../../navigation/types';

type Nav = NavigationProp<CustomerStackParamList>;

export function ProfileScreen() {
  const t = useTheme();
  const nav = useNavigation<Nav>();
  const insets = useSafeAreaInsets();
  const { uid, reset, setMode } = useSession();
  const [user, setUser] = useState<UserDoc | null>(null);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState('');
  const [area, setArea] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!uid) return;
    return api.streamUser(uid, u => {
      setUser(u);
      if (u) {
        setName(u.name);
        setArea(u.defaultArea ?? '');
      }
    });
  }, [uid]);

  const save = async () => {
    if (!name.trim()) return;
    setBusy(true);
    try {
      await api.createProfile({ name: name.trim(), defaultArea: area.trim() || undefined });
      setEditing(false);
    } finally {
      setBusy(false);
    }
  };

  const signOut = () => {
    api.signOut();
    reset();
  };

  const initial = (user?.name ?? uid ?? 'A').slice(0, 1).toUpperCase();

  // Section label (uppercase, tracked) — matches the design's group headers.
  const Label = ({ children }: { children: string }) => (
    <Text
      style={{
        fontSize: 11,
        fontFamily: t.fonts.bodyBold,
        letterSpacing: 0.9,
        textTransform: 'uppercase',
        color: '#7A8B86',
        marginBottom: 8,
      }}>
      {children}
    </Text>
  );

  // Restyled settings row. Preserves the real handlers; only the presentation changes.
  const SettingsRow = ({
    icon,
    label,
    onPress,
    last,
  }: {
    icon: string;
    label: string;
    onPress: () => void;
    last?: boolean;
  }) => (
    <Pressable
      onPress={onPress}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        padding: 14,
        borderBottomWidth: last ? 0 : 1,
        borderBottomColor: '#F0F3F1',
      }}>
      <Icon name={icon} size={19} color={t.colors.textMuted} strokeWidth={2} />
      <Text style={{ flex: 1, fontSize: 14.5, fontFamily: t.fonts.bodyMedium, color: t.colors.text }}>
        {label}
      </Text>
      <Icon name="chevron-right" size={16} color={t.colors.borderStrong} strokeWidth={2.4} />
    </Pressable>
  );

  return (
    <View style={{ flex: 1, backgroundColor: t.colors.bg }}>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top, paddingBottom: 24 }}>
        {/* Profile header card */}
        <View
          style={{
            backgroundColor: t.colors.surface,
            borderBottomWidth: 1,
            borderBottomColor: t.colors.border,
            paddingVertical: 20,
            paddingHorizontal: 18,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 14,
          }}>
          <View
            style={{
              width: 54,
              height: 54,
              borderRadius: 27,
              backgroundColor: t.colors.brand,
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            <Text style={{ color: t.colors.onBrand, fontFamily: t.fonts.display, fontSize: 22 }}>{initial}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 18, fontFamily: t.fonts.display, color: t.colors.text }}>
              {user?.name ?? '—'}
            </Text>
            <Text style={{ fontSize: 13, color: t.colors.textMuted, marginTop: 2 }}>
              {user?.phone ?? 'Verified'}
            </Text>
          </View>
        </View>

        <View style={{ padding: 16, gap: 16 }}>
          {/* Edit profile form (kept from the original screen) */}
          {editing ? (
            <View>
              <Label>Edit profile</Label>
              <View
                style={{
                  backgroundColor: t.colors.surface,
                  borderWidth: 1,
                  borderColor: t.colors.border,
                  borderRadius: 14,
                  padding: 14,
                  gap: t.spacing.sm,
                }}>
                <TextField label="Name" value={name} onChangeText={setName} />
                <TextField label="Area" placeholder="e.g. Karol Bagh" value={area} onChangeText={setArea} />
                <View style={{ flexDirection: 'row', gap: t.spacing.sm }}>
                  <View style={{ flex: 1 }}>
                    <Button label="Cancel" onPress={() => setEditing(false)} variant="ghost" size="md" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Button label="Save" onPress={save} loading={busy} disabled={!name.trim()} size="md" />
                  </View>
                </View>
              </View>
            </View>
          ) : null}

          {/* Saved vehicles — GarageManager retains all vehicle CRUD logic */}
          <View>
            <Label>Saved vehicles</Label>
            {uid ? <GarageManager uid={uid} /> : null}
          </View>

          {/* MilJaega — feature-expansion entries */}
          <View>
            <Label>MilJaega</Label>
            <View
              style={{
                backgroundColor: t.colors.surface,
                borderWidth: 1,
                borderColor: t.colors.border,
                borderRadius: 14,
                overflow: 'hidden',
              }}>
              <SettingsRow icon="rupee" label="Wallet & credits" onPress={() => nav.navigate('Wallet')} />
              <SettingsRow icon="gift" label="Refer & earn" onPress={() => nav.navigate('ReferEarn')} />
              <SettingsRow icon="heart" label="Saved shops" onPress={() => nav.navigate('SavedShops')} />
              <SettingsRow icon="refresh" label="My subscriptions" onPress={() => nav.navigate('MySubscriptions')} last />
            </View>
          </View>

          {/* Settings — real actions restyled into the design's row list */}
          <View>
            <Label>Settings</Label>
            <View
              style={{
                backgroundColor: t.colors.surface,
                borderWidth: 1,
                borderColor: t.colors.border,
                borderRadius: 14,
                overflow: 'hidden',
              }}>
              <SettingsRow icon="user" label="Edit profile" onPress={() => setEditing(true)} />
              <SettingsRow icon="briefcase" label="Switch to Shop app" onPress={() => setMode('shop')} />
              <SettingsRow icon="grid" label="Design system" onPress={() => nav.navigate('DesignGallery')} last />
            </View>
          </View>

          {/* Log out */}
          <Pressable onPress={signOut} style={{ alignItems: 'center', paddingVertical: 6 }}>
            <Text style={{ fontSize: 14, fontFamily: t.fonts.bodyBold, color: t.colors.danger }}>Log out</Text>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}
