/**
 * Auth flow (Part 2):
 *   A0 Onboarding  → choose customer/shop, see the safety promise
 *   A1 EnterPhone  → +91 number → startPhoneAuth (Firebase Phone Auth)
 *   A1b VerifyOtp  → 6-digit code → confirmPhoneAuth
 *   CreateProfile  → first login only → createProfile → session set
 * Session persists via MMKV (store/session).
 */
import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Pressable,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  useWindowDimensions,
  type NativeSyntheticEvent,
  type NativeScrollEvent,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  useNavigation,
  type NavigationProp,
  type RouteProp,
} from '@react-navigation/native';
import { Text, Icon, Gradient, OtpInput, TextField } from '../../components';
import { useTheme } from '../../theme';
import { useSession } from '../../store/session';
import { api } from '../../api';
import type { AuthStackParamList } from '../../navigation/types';

type Nav = NavigationProp<AuthStackParamList>;
const isValidPhone = (d: string) => /^[6-9]\d{9}$/.test(d);

// Gradient stops + light-on-teal text used across the auth flow.
const GRADIENT: [string, string, string] = ['#0F7B6C', '#0A5C51', '#083F38'];
const LIGHT_ON_TEAL = '#BFE4DC';
const SHEET_LABEL = '#7A8B86';

// ── A0 ────────────────────────────────────────────────────────────────
export function OnboardingScreen() {
  const t = useTheme();
  const nav = useNavigation<Nav>();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const setMode = useSession(s => s.setMode);
  const scroller = useRef<ScrollView>(null);
  const [index, setIndex] = useState(0);
  const LAST = 2;

  const go = (mode: 'customer' | 'shop') => {
    setMode(mode);
    nav.navigate('EnterPhone');
  };

  // Single source of truth for the active slide: state, kept in sync with scroll.
  const goTo = (i: number) => {
    scroller.current?.scrollTo({ x: i * width, animated: true });
    setIndex(i);
  };
  const onScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    setIndex(Math.round(e.nativeEvent.contentOffset.x / width));
  };

  // One slide — identical tile/typography to the (kept) trust slide.
  const slide = (key: string, icon: string, title: string, body: React.ReactNode) => (
    <View key={key} style={{ width, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 32 }}>
      <View
        style={{
          width: 92,
          height: 92,
          borderRadius: 28,
          backgroundColor: 'rgba(255,255,255,0.14)',
          borderWidth: 1,
          borderColor: 'rgba(255,255,255,0.18)',
          alignItems: 'center',
          justifyContent: 'center',
        }}>
        <Icon name={icon} size={46} color="#fff" strokeWidth={1.8} />
      </View>
      <Text
        align="center"
        style={{ fontFamily: t.fonts.displayBold, fontSize: 29, lineHeight: 32, letterSpacing: -0.6, color: '#fff', marginTop: 26 }}>
        {title}
      </Text>
      <Text align="center" style={{ fontSize: 15.5, lineHeight: 23, color: '#CFEBE4', marginTop: 12, maxWidth: 290 }}>
        {body}
      </Text>
    </View>
  );

  const bold = (text: string) => (
    <Text style={{ color: '#fff', fontFamily: t.fonts.bodySemiBold }}>{text}</Text>
  );

  return (
    <Gradient colors={GRADIENT} direction="diag" style={{ flex: 1 }}>
      {/* decorative orb */}
      <View
        style={{
          position: 'absolute',
          top: -50,
          left: -40,
          width: 180,
          height: 180,
          borderRadius: 90,
          backgroundColor: 'rgba(255,255,255,0.05)',
        }}
      />
      <View style={{ flex: 1, paddingTop: insets.top }}>
        {/* Skip — slides 1 & 2 only → jump to the trust/role slide */}
        {index < LAST ? (
          <Pressable
            onPress={() => goTo(LAST)}
            hitSlop={10}
            style={{ position: 'absolute', top: insets.top + 8, right: 22, zIndex: 10, padding: 6 }}>
            <Text style={{ fontFamily: t.fonts.bodySemiBold, fontSize: 14, color: '#CFEBE4' }}>Skip</Text>
          </Pressable>
        ) : null}

        {/* Paging carousel */}
        <ScrollView
          ref={scroller}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={onScrollEnd}
          style={{ flex: 1 }}>
          {slide(
            'discover',
            'search',
            'Anything you need? Mil jaega.',
            <>Search for any product. {bold('Nearby shops reply')} with price and availability — in minutes.</>,
          )}
          {slide(
            'sourcing',
            'box',
            'Not in stock? Arranged.',
            <>If no nearby shop has it, {bold('one sources it for you')} — with a {bold('ready-by date')} you can count on.</>,
          )}
          {slide(
            'trust',
            'shield',
            '100% safe to pay',
            <>Your payment is {bold('held safely')} and released to the shop only after you collect. Not delivered? {bold('Full refund.')}</>,
          )}
        </ScrollView>

        {/* footer: pager dots + (Next  |  role choice on the last slide) */}
        <View style={{ paddingHorizontal: 32, paddingBottom: insets.bottom + 30 }}>
          <View style={{ flexDirection: 'row', gap: 7, justifyContent: 'center', marginBottom: 22 }}>
            {[0, 1, 2].map(i => (
              <View
                key={i}
                style={{
                  width: i === index ? 22 : 8,
                  height: 8,
                  borderRadius: i === index ? 5 : 4,
                  backgroundColor: i === index ? '#fff' : 'rgba(255,255,255,0.35)',
                }}
              />
            ))}
          </View>

          {index < LAST ? (
            <Pressable
              onPress={() => goTo(index + 1)}
              style={({ pressed }) => ({
                backgroundColor: '#fff',
                borderRadius: 15,
                paddingVertical: 16,
                alignItems: 'center',
                opacity: pressed ? 0.92 : 1,
              })}>
              <Text style={{ fontFamily: t.fonts.displayBold, fontSize: 16.5, color: t.colors.brandDark }}>Next</Text>
            </Pressable>
          ) : (
            <>
              <Text align="center" style={{ fontSize: 13, color: '#CFEBE4', marginBottom: 12 }}>
                How will you use MilJaega?
              </Text>

              <Pressable
                onPress={() => go('customer')}
                style={({ pressed }) => ({
                  backgroundColor: '#fff',
                  borderRadius: 15,
                  paddingVertical: 16,
                  alignItems: 'center',
                  opacity: pressed ? 0.92 : 1,
                })}>
                <Text style={{ fontFamily: t.fonts.displayBold, fontSize: 16.5, color: t.colors.brandDark }}>
                  I need a part
                </Text>
              </Pressable>

              <Pressable
                onPress={() => go('shop')}
                style={({ pressed }) => ({
                  backgroundColor: 'rgba(255,255,255,0.12)',
                  borderWidth: 1,
                  borderColor: 'rgba(255,255,255,0.28)',
                  borderRadius: 15,
                  paddingVertical: 16,
                  alignItems: 'center',
                  marginTop: 12,
                  opacity: pressed ? 0.85 : 1,
                })}>
                <Text style={{ fontFamily: t.fonts.displayBold, fontSize: 16.5, color: '#fff' }}>
                  I own a shop
                </Text>
              </Pressable>
            </>
          )}
        </View>
      </View>
    </Gradient>
  );
}

// ── A1 ────────────────────────────────────────────────────────────────
export function EnterPhoneScreen() {
  const t = useTheme();
  const nav = useNavigation<Nav>();
  const insets = useSafeAreaInsets();
  const [digits, setDigits] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  const submit = async () => {
    if (!isValidPhone(digits)) {
      setError('Enter a valid 10-digit mobile number.');
      return;
    }
    setBusy(true);
    setError(undefined);
    try {
      const phone = `+91${digits}`;
      const { verificationId } = await api.startPhoneAuth(phone);
      nav.navigate('VerifyOtp', { verificationId, phone });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not send OTP. Try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Gradient colors={GRADIENT} direction="diag" style={{ flex: 1 }}>
        <View
          style={{
            position: 'absolute',
            top: -60,
            right: -50,
            width: 200,
            height: 200,
            borderRadius: 100,
            backgroundColor: 'rgba(255,255,255,0.06)',
          }}
        />
        <View
          style={{
            position: 'absolute',
            bottom: 200,
            left: -70,
            width: 180,
            height: 180,
            borderRadius: 90,
            backgroundColor: 'rgba(255,255,255,0.05)',
          }}
        />
        <View style={{ flex: 1, paddingTop: insets.top }}>
          {/* hero */}
          <View style={{ flex: 1, justifyContent: 'center', paddingHorizontal: 30 }}>
            <View
              style={{
                width: 64,
                height: 64,
                borderRadius: 19,
                backgroundColor: t.colors.accent,
                alignItems: 'center',
                justifyContent: 'center',
                shadowColor: '#000',
                shadowOpacity: 0.25,
                shadowRadius: 15,
                shadowOffset: { width: 0, height: 12 },
                elevation: 8,
              }}>
              <Icon name="search-check" size={34} color="#07231d" strokeWidth={2.4} />
            </View>
            <Text
              style={{
                fontFamily: t.fonts.displayBold,
                fontSize: 38,
                letterSpacing: -1,
                color: '#fff',
                marginTop: 22,
              }}>
              MilJaega
            </Text>
            <Text style={{ fontSize: 16, lineHeight: 23, color: LIGHT_ON_TEAL, marginTop: 8, maxWidth: 280 }}>
              Search once — nearby shops reply with price & availability.
            </Text>
          </View>

          {/* bottom sheet */}
          <View
            style={{
              backgroundColor: t.colors.surface,
              borderTopLeftRadius: 26,
              borderTopRightRadius: 26,
              paddingHorizontal: 24,
              paddingTop: 26,
              paddingBottom: insets.bottom + 30,
            }}>
            <Text
              style={{
                fontFamily: t.fonts.bodyBold,
                fontSize: 12,
                letterSpacing: 0.9,
                color: SHEET_LABEL,
              }}>
              ENTER YOUR MOBILE NUMBER
            </Text>
            <Text style={{ fontSize: 14, color: t.colors.textMuted, marginTop: 6 }}>
              We'll text an OTP to this number
            </Text>

            <View style={{ flexDirection: 'row', gap: 10, marginTop: 18 }}>
              <View
                style={{
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderWidth: 1.5,
                  borderColor: t.colors.border,
                  borderRadius: 13,
                  height: 56,
                  paddingHorizontal: 15,
                }}>
                <Text style={{ fontFamily: t.fonts.bodyBold, fontSize: 16, color: t.colors.text }}>+91</Text>
              </View>
              <View
                style={{
                  flex: 1,
                  borderWidth: 1.5,
                  borderColor: t.colors.brand,
                  borderRadius: 13,
                  height: 56,
                  justifyContent: 'center',
                  paddingHorizontal: 16,
                }}>
                <TextInput
                  value={digits}
                  onChangeText={d => setDigits(d.replace(/[^0-9]/g, '').slice(0, 10))}
                  keyboardType="number-pad"
                  maxLength={10}
                  autoFocus
                  placeholder="98765 43210"
                  placeholderTextColor={t.colors.textFaint}
                  style={{
                    fontFamily: t.fonts.bodyBold,
                    fontSize: 19,
                    letterSpacing: 0.4,
                    color: t.colors.text,
                    padding: 0,
                  }}
                />
              </View>
            </View>

            {error ? (
              <Text variant="caption" color="danger" style={{ marginTop: 8 }}>
                {error}
              </Text>
            ) : null}

            <Pressable
              onPress={submit}
              disabled={busy || digits.length !== 10}
              style={({ pressed }) => ({
                backgroundColor: t.colors.brand,
                borderRadius: 15,
                paddingVertical: 16,
                alignItems: 'center',
                marginTop: 18,
                opacity: busy || digits.length !== 10 ? 0.5 : pressed ? 0.92 : 1,
                shadowColor: t.colors.brand,
                shadowOpacity: 0.3,
                shadowRadius: 12,
                shadowOffset: { width: 0, height: 10 },
                elevation: 4,
              })}>
              <Text style={{ fontFamily: t.fonts.displayBold, fontSize: 16.5, color: t.colors.onBrand }}>
                {busy ? 'Sending…' : 'Get OTP'}
              </Text>
            </Pressable>

            <Text align="center" style={{ fontSize: 11.5, lineHeight: 16, color: t.colors.textFaint, marginTop: 14 }}>
              By continuing you agree to MilJaega's{' '}
              <Text style={{ color: t.colors.brand, fontFamily: t.fonts.bodySemiBold }}>Terms</Text> &{' '}
              <Text style={{ color: t.colors.brand, fontFamily: t.fonts.bodySemiBold }}>Privacy</Text>
            </Text>
          </View>
        </View>
      </Gradient>
    </KeyboardAvoidingView>
  );
}

// ── A1b ───────────────────────────────────────────────────────────────
const RESEND_SECS = 30;

export function VerifyOtpScreen({ route }: { route: RouteProp<AuthStackParamList, 'VerifyOtp'> }) {
  const t = useTheme();
  const nav = useNavigation<Nav>();
  const insets = useSafeAreaInsets();
  const { setSession, setHasProfile } = useSession();
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [verificationId, setVerificationId] = useState(route.params.verificationId);
  const [left, setLeft] = useState(RESEND_SECS);

  useEffect(() => {
    if (left <= 0) return;
    const id = setInterval(() => setLeft(v => v - 1), 1000);
    return () => clearInterval(id);
  }, [left]);

  const verify = async (value: string) => {
    setBusy(true);
    setError(undefined);
    try {
      const { uid } = await api.confirmPhoneAuth(verificationId, value);
      const existing = await api.getUser(uid);
      if (existing) {
        setSession(uid);
        setHasProfile(true); // RootNavigator switches to the app
      } else {
        nav.navigate('CreateProfile', { uid });
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Incorrect code. Try again.');
      setCode('');
    } finally {
      setBusy(false);
    }
  };

  const resend = async () => {
    setError(undefined);
    setCode('');
    const { verificationId: id } = await api.startPhoneAuth(route.params.phone);
    setVerificationId(id);
    setLeft(RESEND_SECS);
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Gradient colors={GRADIENT} direction="diag" style={{ flex: 1 }}>
        <View
          style={{
            position: 'absolute',
            top: -60,
            right: -50,
            width: 200,
            height: 200,
            borderRadius: 100,
            backgroundColor: 'rgba(255,255,255,0.06)',
          }}
        />
        <View style={{ flex: 1, paddingTop: insets.top }}>
          {/* back */}
          <View style={{ paddingHorizontal: 20, paddingTop: 16 }}>
            <Pressable onPress={() => nav.goBack()} hitSlop={10} style={{ alignSelf: 'flex-start' }}>
              <Icon name="chevron-left" size={24} color="#fff" strokeWidth={2.2} />
            </Pressable>
          </View>

          {/* hero */}
          <View style={{ flex: 1, justifyContent: 'center', paddingHorizontal: 30 }}>
            <View
              style={{
                width: 60,
                height: 60,
                borderRadius: 18,
                backgroundColor: 'rgba(255,255,255,0.14)',
                borderWidth: 1,
                borderColor: 'rgba(255,255,255,0.18)',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <Icon name="lock" size={30} color="#fff" strokeWidth={2} />
            </View>
            <Text
              style={{
                fontFamily: t.fonts.displayBold,
                fontSize: 30,
                letterSpacing: -0.6,
                color: '#fff',
                marginTop: 20,
              }}>
              Enter OTP
            </Text>
            <Text style={{ fontSize: 15, lineHeight: 21, color: LIGHT_ON_TEAL, marginTop: 8 }}>
              We've sent a 6-digit code to your phone.
            </Text>
          </View>

          {/* bottom sheet */}
          <View
            style={{
              backgroundColor: t.colors.surface,
              borderTopLeftRadius: 26,
              borderTopRightRadius: 26,
              paddingHorizontal: 24,
              paddingTop: 26,
              paddingBottom: insets.bottom + 30,
            }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Text style={{ fontFamily: t.fonts.bodyBold, fontSize: 12, letterSpacing: 0.9, color: SHEET_LABEL }}>
                ENTER THE CODE
              </Text>
              <Pressable onPress={() => nav.goBack()} hitSlop={8}>
                <Text style={{ fontFamily: t.fonts.bodyBold, fontSize: 12.5, color: t.colors.brand }}>
                  ‹ Change number
                </Text>
              </Pressable>
            </View>
            <Text style={{ fontSize: 14, color: t.colors.textMuted, marginTop: 6 }}>
              Sent to{' '}
              <Text style={{ color: t.colors.text, fontFamily: t.fonts.bodySemiBold }}>{route.params.phone}</Text>
            </Text>

            <View style={{ marginTop: 18 }}>
              <OtpInput value={code} onChange={setCode} onComplete={verify} />
            </View>

            {error ? (
              <Text variant="caption" color="danger" align="center" style={{ marginTop: 12 }}>
                {error}
              </Text>
            ) : null}

            {left > 0 ? (
              <Text align="center" style={{ fontSize: 13, color: t.colors.textFaint, marginTop: 14 }}>
                Resend code in 0:{left < 10 ? `0${left}` : left}
              </Text>
            ) : (
              <Text
                onPress={resend}
                align="center"
                style={{ fontSize: 13, color: t.colors.brand, fontFamily: t.fonts.bodySemiBold, marginTop: 14 }}>
                Resend code
              </Text>
            )}

            <Pressable
              onPress={() => verify(code)}
              disabled={busy || code.length !== 6}
              style={({ pressed }) => ({
                backgroundColor: t.colors.brand,
                borderRadius: 15,
                paddingVertical: 16,
                alignItems: 'center',
                marginTop: 18,
                opacity: busy || code.length !== 6 ? 0.5 : pressed ? 0.92 : 1,
                shadowColor: t.colors.brand,
                shadowOpacity: 0.3,
                shadowRadius: 12,
                shadowOffset: { width: 0, height: 10 },
                elevation: 4,
              })}>
              <Text style={{ fontFamily: t.fonts.displayBold, fontSize: 16.5, color: t.colors.onBrand }}>
                {busy ? 'Verifying…' : 'Verify & continue'}
              </Text>
            </Pressable>
          </View>
        </View>
      </Gradient>
    </KeyboardAvoidingView>
  );
}

// ── CreateProfile (first login) ───────────────────────────────────────
export function CreateProfileScreen({ route }: { route: RouteProp<AuthStackParamList, 'CreateProfile'> }) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { setSession, setHasProfile } = useSession();
  const [name, setName] = useState('');
  const [area, setArea] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  const submit = async () => {
    if (name.trim().length < 2) {
      setError('Please enter your name.');
      return;
    }
    setBusy(true);
    setError(undefined);
    try {
      await api.createProfile({ name: name.trim(), defaultArea: area.trim() || undefined });
      setSession(route.params.uid);
      setHasProfile(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save your profile.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Gradient colors={GRADIENT} direction="diag" style={{ flex: 1 }}>
        <View
          style={{
            position: 'absolute',
            top: -60,
            right: -50,
            width: 200,
            height: 200,
            borderRadius: 100,
            backgroundColor: 'rgba(255,255,255,0.06)',
          }}
        />
        <View style={{ flex: 1, paddingTop: insets.top }}>
          {/* hero */}
          <View style={{ flex: 1, justifyContent: 'center', paddingHorizontal: 30 }}>
            <View
              style={{
                width: 60,
                height: 60,
                borderRadius: 18,
                backgroundColor: 'rgba(255,255,255,0.14)',
                borderWidth: 1,
                borderColor: 'rgba(255,255,255,0.18)',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <Icon name="user" size={30} color="#fff" strokeWidth={2} />
            </View>
            <Text
              style={{
                fontFamily: t.fonts.displayBold,
                fontSize: 30,
                letterSpacing: -0.6,
                color: '#fff',
                marginTop: 20,
              }}>
              Welcome!
            </Text>
            <Text style={{ fontSize: 15, lineHeight: 21, color: LIGHT_ON_TEAL, marginTop: 8, maxWidth: 280 }}>
              Just your name to get started. You can add your area now or later.
            </Text>
          </View>

          {/* bottom sheet */}
          <View
            style={{
              backgroundColor: t.colors.surface,
              borderTopLeftRadius: 26,
              borderTopRightRadius: 26,
              paddingHorizontal: 24,
              paddingTop: 26,
              paddingBottom: insets.bottom + 30,
              gap: 14,
            }}>
            <TextField
              label="Your name"
              placeholder="e.g. Rahul"
              value={name}
              onChangeText={setName}
              autoFocus
              error={error}
            />
            <TextField
              label="Area (optional)"
              placeholder="e.g. Sector 14, Gurugram"
              value={area}
              onChangeText={setArea}
            />

            <View
              style={{
                flexDirection: 'row',
                gap: 10,
                backgroundColor: t.colors.brandSofter,
                borderRadius: 13,
                padding: 13,
              }}>
              <Icon name="lock" size={17} color={t.colors.brand} strokeWidth={2} />
              <Text style={{ flex: 1, fontSize: 12.5, lineHeight: 18, color: t.colors.textMuted }}>
                We never share your number with shops. You stay anonymous until you choose a reply.
              </Text>
            </View>

            <Pressable
              onPress={submit}
              disabled={busy || name.trim().length < 2}
              style={({ pressed }) => ({
                backgroundColor: t.colors.brand,
                borderRadius: 15,
                paddingVertical: 16,
                alignItems: 'center',
                marginTop: 2,
                opacity: busy || name.trim().length < 2 ? 0.5 : pressed ? 0.92 : 1,
                shadowColor: t.colors.brand,
                shadowOpacity: 0.3,
                shadowRadius: 12,
                shadowOffset: { width: 0, height: 10 },
                elevation: 4,
              })}>
              <Text style={{ fontFamily: t.fonts.displayBold, fontSize: 16.5, color: t.colors.onBrand }}>
                {busy ? 'Saving…' : 'Continue'}
              </Text>
            </Pressable>
          </View>
        </View>
      </Gradient>
    </KeyboardAvoidingView>
  );
}
