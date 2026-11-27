/**
 * B1 — Register shop + KYC. Adaptive:
 *   no shop        → onboardShop (name, categories, area, phone)
 *   shop, unverified → startKyc (PAN, bank) → Razorpay linked account
 *   verified       → confirmation summary
 */
import React, { useEffect, useState } from 'react';
import {
  View,
  ScrollView,
  TextInput,
  Pressable,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, type NavigationProp } from '@react-navigation/native';
import { Screen, Text, Icon, Loading } from '../../components';
import { useTheme } from '../../theme';
import { useShop } from '../../store/shop';
import { api } from '../../api';
import { DEFAULT_LOCATION } from '../../config';
import type { CategoryDoc } from '../../api/types';
import type { ShopStackParamList } from '../../navigation/types';

type Nav = NavigationProp<ShopStackParamList>;

/* ── shared building blocks ─────────────────────────────────────────────── */

function ShopHeader({ title, subtitle }: { title: string; subtitle: string }) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View
      style={{
        backgroundColor: t.colors.brandDark,
        paddingHorizontal: 16,
        paddingTop: insets.top + 14,
        paddingBottom: 18,
      }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Text
          style={{
            fontSize: 10,
            letterSpacing: 1,
            fontFamily: t.fonts.bodyBold,
            color: '#9FD3C8',
            backgroundColor: 'rgba(255,255,255,0.1)',
            paddingHorizontal: 8,
            paddingVertical: 4,
            borderRadius: 6,
            overflow: 'hidden',
          }}>
          FOR SHOPS
        </Text>
      </View>
      <Text
        style={{
          fontFamily: t.fonts.displayBold,
          fontSize: 22,
          color: t.colors.onBrand,
          marginTop: 12,
        }}>
        {title}
      </Text>
      <Text style={{ fontSize: 13, color: '#9FD3C8', marginTop: 3, lineHeight: 18 }}>{subtitle}</Text>
    </View>
  );
}

function FieldLabel({ children }: { children: string }) {
  const t = useTheme();
  return (
    <Text
      style={{
        fontSize: 11,
        letterSpacing: 0.9,
        fontFamily: t.fonts.bodyBold,
        color: '#7A8B86',
        marginBottom: 7,
      }}>
      {children.toUpperCase()}
    </Text>
  );
}

function ShopInput({
  label,
  containerStyle,
  ...input
}: { label: string; containerStyle?: ViewStyle } & TextInputProps) {
  const t = useTheme();
  return (
    <View style={containerStyle}>
      <FieldLabel>{label}</FieldLabel>
      <TextInput
        {...input}
        placeholderTextColor={t.colors.textFaint}
        style={{
          backgroundColor: t.colors.surface,
          borderWidth: 1,
          borderColor: t.colors.border,
          borderRadius: t.radius.md,
          paddingHorizontal: 14,
          paddingVertical: 13,
          fontSize: 15,
          fontFamily: t.fonts.bodySemiBold,
          color: t.colors.text,
        }}
      />
    </View>
  );
}

function StatusPill({
  label,
  color,
  bg,
}: {
  label: string;
  color: string;
  bg: string;
}) {
  const t = useTheme();
  return (
    <Text
      style={{
        fontSize: 11,
        fontFamily: t.fonts.bodyBold,
        color,
        backgroundColor: bg,
        paddingHorizontal: 9,
        paddingVertical: 4,
        borderRadius: 7,
        overflow: 'hidden',
      }}>
      {label}
    </Text>
  );
}

/** Bank & KYC teaser card (matches B1). `unlocked` flips the pending → verified emphasis. */
function KycCard({ unlocked }: { unlocked?: boolean }) {
  const t = useTheme();
  return (
    <View
      style={{
        backgroundColor: t.colors.surface,
        borderWidth: 1,
        borderColor: t.colors.border,
        borderRadius: 14,
        padding: 15,
      }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9 }}>
        <Icon name="card" size={19} color={t.colors.brandDark} strokeWidth={2} />
        <Text style={{ flex: 1, fontSize: 14, fontFamily: t.fonts.bodyBold, color: t.colors.text }}>
          Bank &amp; KYC for payouts
        </Text>
        <StatusPill
          label={unlocked ? 'Done' : 'Later step'}
          color={unlocked ? t.colors.success : '#B0771A'}
          bg={unlocked ? t.colors.successSoft : '#FBEFD8'}
        />
      </View>
      <Text style={{ fontSize: 12.5, color: t.colors.textMuted, marginTop: 8, lineHeight: 17.5 }}>
        Add your bank account + PAN to receive payouts. You can start replying now and finish this
        before your first payout.
      </Text>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 7,
          marginTop: 12,
          paddingTop: 12,
          borderTopWidth: 1,
          borderTopColor: '#F0F3F1',
        }}>
        <StatusPill label="Pending" color="#B0771A" bg="#FBEFD8" />
        <Icon name="chevron-right" size={14} color={t.colors.borderStrong} strokeWidth={2.4} />
        <StatusPill
          label="Verified — payouts unlocked"
          color={t.colors.success}
          bg={t.colors.successSoft}
        />
      </View>
    </View>
  );
}

function PrimaryAction({
  label,
  onPress,
  loading,
}: {
  label: string;
  onPress: () => void;
  loading?: boolean;
}) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View
      style={{
        backgroundColor: t.colors.surface,
        borderTopWidth: 1,
        borderTopColor: t.colors.border,
        paddingHorizontal: 16,
        paddingTop: 12,
        paddingBottom: insets.bottom + 14,
      }}>
      <Pressable
        onPress={onPress}
        disabled={loading}
        style={({ pressed }) => ({
          backgroundColor: t.colors.brandDark,
          borderRadius: 15,
          paddingVertical: 16,
          alignItems: 'center',
          justifyContent: 'center',
          opacity: loading ? 0.6 : pressed ? 0.9 : 1,
          shadowColor: t.colors.brandDark,
          shadowOpacity: 0.3,
          shadowRadius: 24,
          shadowOffset: { width: 0, height: 10 },
          elevation: 6,
        })}>
        {loading ? (
          <ActivityIndicator color={t.colors.onBrand} />
        ) : (
          <Text
            style={{
              fontFamily: t.fonts.display,
              fontSize: 16.5,
              color: t.colors.onBrand,
            }}>
            {label}
          </Text>
        )}
      </Pressable>
    </View>
  );
}

function ErrorNote({ message }: { message?: string }) {
  const t = useTheme();
  if (!message) return null;
  return (
    <Text style={{ fontSize: 13, color: t.colors.danger, fontFamily: t.fonts.bodyMedium }}>{message}</Text>
  );
}

/* ── screen ─────────────────────────────────────────────────────────────── */

export function RegisterScreen() {
  const { shop, loading } = useShop();

  if (loading) {
    return (
      <Screen>
        <Loading />
      </Screen>
    );
  }
  if (!shop) return <OnboardForm />;
  if (shop.kycStatus !== 'verified') return <KycForm shopId={shop.id} />;
  return <VerifiedSummary name={shop.name} area={shop.area} bankLast4={shop.bankLast4} />;
}

function OnboardForm() {
  const t = useTheme();
  const [categories, setCategories] = useState<CategoryDoc[]>([]);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [area, setArea] = useState<string>(DEFAULT_LOCATION.area);
  const [picked, setPicked] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  useEffect(() => {
    api.listCategories().then(setCategories);
  }, []);

  const toggle = (id: string) =>
    setPicked(p => (p.includes(id) ? p.filter(x => x !== id) : [...p, id]));

  const submit = async () => {
    if (!name.trim() || picked.length === 0 || !phone.trim()) {
      setError('Add your shop name, phone and at least one category.');
      return;
    }
    setBusy(true);
    setError(undefined);
    try {
      await api.onboardShop({
        name: name.trim(),
        categories: picked,
        area: area.trim() || DEFAULT_LOCATION.area,
        geo: { ...DEFAULT_LOCATION.geo },
        phone: phone.trim(),
      });
      // ShopProvider stream will pick up the new shop and switch to KYC.
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not register your shop.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: t.colors.bg }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ShopHeader
        title="Register your shop"
        subtitle="Free to join. You only pay when you make a sale."
      />
      <ScrollView
        style={{ flex: 1 }}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: 16, paddingBottom: 20, gap: 14 }}>
        <ShopInput
          label="Shop name"
          placeholder="e.g. Sharma Electronics"
          value={name}
          onChangeText={setName}
        />

        <View>
          <FieldLabel>Category</FieldLabel>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {categories.map(c => {
              const selected = picked.includes(c.id);
              return (
                <Pressable
                  key={c.id}
                  onPress={() => toggle(c.id)}
                  style={{
                    backgroundColor: selected ? t.colors.brandDark : t.colors.surface,
                    borderWidth: selected ? 0 : 1,
                    borderColor: t.colors.border,
                    paddingHorizontal: 14,
                    paddingVertical: 8,
                    borderRadius: 20,
                  }}>
                  <Text
                    style={{
                      fontSize: 13,
                      fontFamily: selected ? t.fonts.bodyBold : t.fonts.bodySemiBold,
                      color: selected ? t.colors.onBrand : '#3E4E49',
                    }}>
                    {c.name}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={{ flexDirection: 'row', gap: 10 }}>
          <ShopInput
            label="Area"
            containerStyle={{ flex: 1 }}
            placeholder="e.g. Karol Bagh"
            value={area}
            onChangeText={setArea}
          />
          <ShopInput
            label="Contact"
            containerStyle={{ flex: 1 }}
            placeholder="98XXXXXXXX"
            keyboardType="number-pad"
            value={phone}
            onChangeText={d => setPhone(d.replace(/[^0-9]/g, '').slice(0, 10))}
          />
        </View>

        <KycCard />

        <ErrorNote message={error} />
      </ScrollView>
      <PrimaryAction label="Create shop" onPress={submit} loading={busy} />
    </KeyboardAvoidingView>
  );
}

function KycForm({ shopId }: { shopId: string }) {
  const t = useTheme();
  const [pan, setPan] = useState('');
  const [acc, setAcc] = useState('');
  const [ifsc, setIfsc] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  const submit = async () => {
    if (pan.trim().length < 10 || acc.trim().length < 6 || ifsc.trim().length < 8) {
      setError('Enter valid PAN, account number and IFSC.');
      return;
    }
    setBusy(true);
    setError(undefined);
    try {
      await api.startKyc({
        shopId,
        pan: pan.trim().toUpperCase(),
        bank: { acc: acc.trim(), ifsc: ifsc.trim().toUpperCase() },
        docUrls: [],
      });
      // Stream flips kycStatus → verified.
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Verification failed. Check your details.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: t.colors.bg }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ShopHeader
        title="Verify to get paid"
        subtitle="A secure Razorpay account sends customer payments to your bank after each pickup."
      />
      <ScrollView
        style={{ flex: 1 }}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: 16, paddingBottom: 20, gap: 14 }}>
        <ShopInput
          label="PAN"
          autoCapitalize="characters"
          placeholder="ABCDE1234F"
          value={pan}
          onChangeText={v => setPan(v.slice(0, 10))}
        />
        <ShopInput
          label="Bank account"
          keyboardType="number-pad"
          placeholder="Account number"
          value={acc}
          onChangeText={d => setAcc(d.replace(/[^0-9]/g, ''))}
        />
        <ShopInput
          label="IFSC"
          autoCapitalize="characters"
          placeholder="e.g. HDFC0001234"
          value={ifsc}
          onChangeText={v => setIfsc(v.slice(0, 11))}
        />

        <KycCard />

        <ErrorNote message={error} />
      </ScrollView>
      <PrimaryAction label="Verify & finish" onPress={submit} loading={busy} />
    </KeyboardAvoidingView>
  );
}

function VerifiedSummary({
  name,
  area,
  bankLast4,
}: {
  name: string;
  area: string;
  bankLast4?: string;
}) {
  const t = useTheme();
  const nav = useNavigation<Nav>();

  return (
    <View style={{ flex: 1, backgroundColor: t.colors.bg }}>
      <ShopHeader title="You're all set 🎉" subtitle="Your shop is verified and can receive payouts." />
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16, paddingBottom: 20, gap: 14 }}>
        <View
          style={{
            backgroundColor: t.colors.surface,
            borderWidth: 1,
            borderColor: t.colors.border,
            borderRadius: 14,
            padding: 16,
          }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9 }}>
            <Text style={{ flex: 1, fontFamily: t.fonts.display, fontSize: 18, color: t.colors.text }}>
              {name}
            </Text>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 5,
                backgroundColor: t.colors.successSoft,
                paddingHorizontal: 9,
                paddingVertical: 5,
                borderRadius: 999,
              }}>
              <Icon name="badge-check" size={14} color={t.colors.success} strokeWidth={2} />
              <Text style={{ fontSize: 11.5, fontFamily: t.fonts.bodyBold, color: t.colors.success }}>
                Verified
              </Text>
            </View>
          </View>
          <Text style={{ fontSize: 13.5, color: t.colors.textMuted, marginTop: 4 }}>{area}</Text>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 9,
              marginTop: 14,
              paddingTop: 14,
              borderTopWidth: 1,
              borderTopColor: '#F0F3F1',
            }}>
            <Icon name="card" size={18} color={t.colors.brandDark} strokeWidth={2} />
            <Text style={{ fontSize: 14, fontFamily: t.fonts.bodyMedium, color: t.colors.text }}>
              Bank •••• {bankLast4 ?? '----'}
            </Text>
          </View>
        </View>

        <KycCard unlocked />

        <Text style={{ fontSize: 13, color: t.colors.textMuted, lineHeight: 19 }}>
          Turn yourself online in Settings to start getting requests.
        </Text>
      </ScrollView>
      <PrimaryAction
        label="Go to incoming requests"
        onPress={() => nav.navigate('Tabs', { screen: 'Incoming' })}
      />
    </View>
  );
}
