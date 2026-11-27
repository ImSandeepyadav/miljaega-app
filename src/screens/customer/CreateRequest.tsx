/**
 * A3 — Create request. Vehicle (My Garage), part photo → identifyPart suggestion,
 * item + category, quality preference, optional note → createRequest → A4.
 * Area/geo default from the profile (or DEFAULT_LOCATION); real GPS is later.
 */
import React, { useEffect, useMemo, useState } from 'react';
import { View, ScrollView, Pressable, KeyboardAvoidingView, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useRoute, type NavigationProp, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Text, Icon, Button, TextField, PhotoPicker, VehiclePicker } from '../../components';
import { useTheme } from '../../theme';
import { useSession } from '../../store/session';
import { api } from '../../api';
import { DEFAULT_LOCATION } from '../../config';
import type { CategoryDoc, Geo, IdentifyPartResult, QualityPref, Vehicle } from '../../api/types';
import type { CustomerStackParamList } from '../../navigation/types';

type Nav = NativeStackNavigationProp<CustomerStackParamList> & NavigationProp<CustomerStackParamList>;

const QUALITY: { key: QualityPref; label: string }[] = [
  { key: 'genuine', label: 'Genuine' },
  { key: 'oem', label: 'OEM' },
  { key: 'aftermarket', label: 'Aftermarket' },
  { key: 'any', label: 'Any' },
];

// Only "Auto Parts" needs a vehicle + Genuine/OEM quality options. Everything else
// (grocery, pharmacy, electronics, hardware) is a plain product request.
const AUTO_CATEGORIES = new Set(['auto']);

type ListItem = { name: string; qty: number; note: string };

export function CreateRequestScreen() {
  const t = useTheme();
  const nav = useNavigation<Nav>();
  const route = useRoute<RouteProp<CustomerStackParamList, 'CreateRequest'>>();
  const insets = useSafeAreaInsets();
  const uid = useSession(s => s.uid)!;

  const [categories, setCategories] = useState<CategoryDoc[]>([]);
  const [item, setItem] = useState(route.params?.item ?? '');
  const [categoryId, setCategoryId] = useState(route.params?.categoryId ?? '');
  const [vehicle, setVehicle] = useState<Vehicle>();
  const [vehicleId, setVehicleId] = useState<string>();
  const [quality, setQuality] = useState<QualityPref>('any');
  const [note, setNote] = useState('');

  // Single vs list mode + the list rows (list mode only).
  const [mode, setMode] = useState<'single' | 'list'>('single');
  const [listItems, setListItems] = useState<ListItem[]>([{ name: '', qty: 1, note: '' }]);

  // Pharmacy — uploaded prescription.
  const [prescriptionUri, setPrescriptionUri] = useState<string>();
  const [prescriptionUrl, setPrescriptionUrl] = useState<string>();
  const [prescriptionBusy, setPrescriptionBusy] = useState(false);

  const [photoUri, setPhotoUri] = useState<string>();
  const [photoUrl, setPhotoUrl] = useState<string>();
  const [uploading, setUploading] = useState(false);
  const [suggestion, setSuggestion] = useState<IdentifyPartResult>();

  const [area, setArea] = useState<string>(DEFAULT_LOCATION.area);
  const [geo, setGeo] = useState<Geo>({ ...DEFAULT_LOCATION.geo });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string>();

  useEffect(() => {
    api.listCategories().then(setCategories);
  }, []);
  useEffect(() => {
    api.getUser(uid).then(u => {
      if (u?.defaultArea) setArea(u.defaultArea);
      if (u?.defaultGeo) setGeo(u.defaultGeo);
    });
  }, [uid]);

  const onPhoto = async (uri: string) => {
    setPhotoUri(uri);
    setUploading(true);
    setSuggestion(undefined);
    try {
      const { downloadUrl } = await api.uploadRequestPhoto(uri);
      setPhotoUrl(downloadUrl);
      const s = await api.identifyPart(downloadUrl, vehicle);
      setSuggestion(s);
    } catch {
      // non-fatal — the customer can still type the item
    } finally {
      setUploading(false);
    }
  };

  const applySuggestion = () => {
    if (!suggestion) return;
    setItem(suggestion.suggestedItem);
    if (categories.some(c => c.id === suggestion.suggestedCategory)) {
      setCategoryId(suggestion.suggestedCategory);
    }
  };

  const onPrescription = async (uri: string) => {
    setPrescriptionUri(uri);
    setPrescriptionBusy(true);
    try {
      const { downloadUrl } = await api.uploadRequestPhoto(uri);
      setPrescriptionUrl(downloadUrl);
    } catch {
      // non-fatal — the customer can retry
    } finally {
      setPrescriptionBusy(false);
    }
  };

  const setRow = (i: number, patch: Partial<ListItem>) =>
    setListItems(prev => prev.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  const addRow = () => setListItems(prev => [...prev, { name: '', qty: 1, note: '' }]);
  const removeRow = (i: number) => setListItems(prev => (prev.length > 1 ? prev.filter((_, j) => j !== i) : prev));

  // Category-driven conditionals (mirror the existing auto-parts block pattern).
  const isPharmacy = categoryId === 'pharmacy';
  const vehicleRequired = AUTO_CATEGORIES.has(categoryId);
  const showGarage = vehicleRequired; // My Garage is Auto-Parts only

  const canSubmit = useMemo(() => {
    if (submitting || !categoryId) return false;
    if (vehicleRequired && !vehicle) return false;
    if (isPharmacy && !prescriptionUrl) return false;
    return mode === 'single'
      ? item.trim().length > 1
      : listItems.some(r => r.name.trim().length > 0);
  }, [submitting, categoryId, vehicleRequired, vehicle, isPharmacy, prescriptionUrl, mode, item, listItems]);

  const submit = async () => {
    if (!categoryId) {
      setError('Pick a category.');
      return;
    }
    if (vehicleRequired && !vehicle) {
      setError('Add your vehicle for this category.');
      return;
    }
    if (isPharmacy && !prescriptionUrl) {
      setError('Upload a valid prescription.');
      return;
    }
    setSubmitting(true);
    setError(undefined);
    try {
      if (mode === 'list') {
        const rows = listItems
          .map(r => ({ name: r.name.trim(), qty: r.qty, note: r.note.trim() || undefined }))
          .filter(r => r.name.length > 0);
        const { requestId } = await api.createListRequest({
          categoryId,
          items: rows,
          qualityPref: quality,
          area,
          geo,
          ...(vehicle ? { vehicle } : {}),
          ...(note.trim() ? { note: note.trim() } : {}),
          ...(prescriptionUrl ? { prescriptionUrl } : {}),
        });
        nav.replace('Searching', { requestId });
      } else {
        const { requestId } = await api.createRequest({
          item: item.trim(),
          categoryId,
          vehicle: vehicle ?? { make: '', model: '' },
          qualityPref: quality,
          area,
          geo,
          ...(note.trim() ? { note: note.trim() } : {}),
          ...(photoUrl ? { photoUrl } : {}),
          ...(prescriptionUrl ? { prescriptionUrl } : {}),
        });
        nav.replace('Searching', { requestId });
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not post your request.');
    } finally {
      setSubmitting(false);
    }
  };

  // — small presentational helpers (screen-local) —
  const Label = ({ children, hint }: { children: string; hint?: string }) => (
    <View style={{ flexDirection: 'row', alignItems: 'baseline', marginBottom: 7 }}>
      <Text style={{ fontSize: 11, fontFamily: t.fonts.bodyBold, letterSpacing: 0.9, color: '#7A8B86' }}>
        {children}
      </Text>
      {hint ? (
        <Text style={{ fontSize: 11, fontFamily: t.fonts.bodyMedium, color: '#AEBAB5' }}> {hint}</Text>
      ) : null}
    </View>
  );

  const Pill = ({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) => (
    <Pressable
      onPress={onPress}
      style={{
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: 20,
        backgroundColor: selected ? t.colors.brand : t.colors.surface,
        borderWidth: selected ? 0 : 1,
        borderColor: t.colors.border,
      }}>
      <Text
        style={{
          fontSize: 13,
          fontFamily: selected ? t.fonts.bodyBold : t.fonts.bodySemiBold,
          color: selected ? t.colors.onBrand : '#3E4E49',
        }}>
        {label}
      </Text>
    </Pressable>
  );

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={{ flex: 1, backgroundColor: t.colors.bg }}>
        {/* Header */}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 13,
            paddingHorizontal: 16,
            paddingTop: insets.top + 8,
            paddingBottom: 14,
            backgroundColor: t.colors.surface,
            borderBottomWidth: 1,
            borderBottomColor: t.colors.border,
          }}>
          <Pressable onPress={() => nav.goBack()} hitSlop={8}>
            <Icon name="chevron-left" size={22} color={t.colors.text} strokeWidth={2.2} />
          </Pressable>
          <View>
            <Text style={{ fontSize: 16.5, fontFamily: t.fonts.display, color: t.colors.text }}>New request</Text>
            <Text style={{ fontSize: 12, color: t.colors.textFaint, marginTop: 1 }}>
              Tell shops exactly what you need
            </Text>
          </View>
        </View>

        {/* Scrollable content */}
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ padding: 16, paddingBottom: 24, gap: 15 }}
          keyboardShouldPersistTaps="handled">
          {/* Single / List mode toggle */}
          <View style={{ flexDirection: 'row', gap: 6, backgroundColor: t.colors.surface, borderWidth: 1, borderColor: t.colors.border, borderRadius: 13, padding: 4 }}>
            {(['single', 'list'] as const).map(m => {
              const on = mode === m;
              return (
                <Pressable
                  key={m}
                  onPress={() => setMode(m)}
                  style={{ flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: 10, backgroundColor: on ? t.colors.brand : 'transparent' }}>
                  <Text style={{ fontSize: 13.5, fontFamily: on ? t.fonts.bodyBold : t.fonts.bodySemiBold, color: on ? t.colors.onBrand : t.colors.textMuted }}>
                    {m === 'single' ? 'Single item' : 'List'}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* My Garage — only for vehicle categories */}
          {showGarage ? (
            <View>
              <Label>MY GARAGE</Label>
              <VehiclePicker
                uid={uid}
                selectedId={vehicleId}
                onChange={(v, id) => {
                  setVehicle(v);
                  setVehicleId(id);
                }}
              />
            </View>
          ) : null}

          {mode === 'single' ? (
            /* Single item name */
            <View>
              <Label>{isPharmacy ? 'MEDICINE' : 'WHAT DO YOU NEED?'}</Label>
              <TextField
                placeholder={isPharmacy ? 'e.g. Dolo 650 strip' : 'e.g. Amul butter 500g'}
                value={item}
                onChangeText={setItem}
              />
            </View>
          ) : (
            /* Multi-item list */
            <View>
              <Label hint="— add each item">ITEMS</Label>
              <View style={{ gap: 10 }}>
                {listItems.map((row, i) => (
                  <View key={i} style={{ backgroundColor: t.colors.surface, borderWidth: 1, borderColor: t.colors.border, borderRadius: 13, padding: 12, gap: 10 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                      <View style={{ flex: 1 }}>
                        <TextField placeholder={`Item ${i + 1}`} value={row.name} onChangeText={v => setRow(i, { name: v })} />
                      </View>
                      {listItems.length > 1 ? (
                        <Pressable onPress={() => removeRow(i)} hitSlop={8}>
                          <Icon name="close" size={18} color={t.colors.textFaint} strokeWidth={2.2} />
                        </Pressable>
                      ) : null}
                    </View>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: t.colors.surfaceAlt, borderRadius: 10, paddingHorizontal: 12, height: 52 }}>
                        <Pressable onPress={() => setRow(i, { qty: Math.max(1, row.qty - 1) })} hitSlop={6}>
                          <Text style={{ fontSize: 18, fontFamily: t.fonts.bodyBold, color: t.colors.textMuted }}>−</Text>
                        </Pressable>
                        <Text style={{ fontSize: 14.5, fontFamily: t.fonts.bodyBold, color: t.colors.text, minWidth: 16, textAlign: 'center' }}>{row.qty}</Text>
                        <Pressable onPress={() => setRow(i, { qty: row.qty + 1 })} hitSlop={6}>
                          <Text style={{ fontSize: 18, fontFamily: t.fonts.bodyBold, color: t.colors.brand }}>+</Text>
                        </Pressable>
                      </View>
                      <View style={{ flex: 1 }}>
                        <TextField placeholder="Note (optional)" value={row.note} onChangeText={v => setRow(i, { note: v })} />
                      </View>
                    </View>
                  </View>
                ))}
                <Pressable onPress={addRow} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderWidth: 1, borderColor: t.colors.brand, borderStyle: 'dashed', borderRadius: 13, paddingVertical: 12 }}>
                  <Icon name="plus" size={16} color={t.colors.brand} strokeWidth={2.4} />
                  <Text style={{ fontSize: 13.5, fontFamily: t.fonts.bodyBold, color: t.colors.brand }}>Add item</Text>
                </Pressable>
              </View>
            </View>
          )}

          {/* Photo of the part (single only) */}
          {mode === 'single' ? (
            <View>
              <Label hint="— optional, helps shops match it">PHOTO</Label>
              <PhotoPicker uri={photoUri} busy={uploading} onPicked={onPhoto} />
            </View>
          ) : null}

          {/* AI match suggestion */}
          {mode === 'single' && suggestion ? (
            <View
              style={{
                flexDirection: 'row',
                gap: 11,
                backgroundColor: '#EEF5FB',
                borderWidth: 1,
                borderColor: '#CFE0F2',
                borderRadius: 13,
                padding: 13,
              }}>
              <View
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 9,
                  backgroundColor: t.colors.info,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                <Icon name="sparkles" size={18} color={t.colors.onBrand} strokeWidth={2} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 10.5, fontFamily: t.fonts.bodyBold, letterSpacing: 0.5, color: '#2C63B0' }}>
                  AI MATCH
                </Text>
                <Text style={{ fontSize: 13.5, color: '#1F3A5C', lineHeight: 18, marginTop: 3 }}>
                  We think this is{' '}
                  <Text style={{ fontSize: 13.5, fontFamily: t.fonts.bodyBold, color: '#1F3A5C' }}>
                    {suggestion.suggestedItem}
                  </Text>
                  . Is this right?
                </Text>
                <Text style={{ fontSize: 12, color: '#2C63B0', marginTop: 4 }}>
                  {Math.round(suggestion.confidence * 100)}% match
                </Text>
                <View style={{ flexDirection: 'row', gap: 8, marginTop: 9 }}>
                  <Pressable
                    onPress={applySuggestion}
                    style={{ backgroundColor: t.colors.info, paddingHorizontal: 16, paddingVertical: 7, borderRadius: 9 }}>
                    <Text style={{ fontSize: 12.5, fontFamily: t.fonts.bodyBold, color: t.colors.onBrand }}>
                      Yes, use this
                    </Text>
                  </Pressable>
                </View>
              </View>
            </View>
          ) : null}

          {/* Switch to List hint (single mode) */}
          {mode === 'single' ? (
            <Pressable
              onPress={() => setMode('list')}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: t.colors.brandSofter, borderWidth: 1, borderColor: '#BCE0D5', borderStyle: 'dashed', borderRadius: 13, paddingVertical: 12, paddingHorizontal: 13 }}>
              <Icon name="plus" size={18} color={t.colors.brand} strokeWidth={2} />
              <Text style={{ flex: 1, fontSize: 13, fontFamily: t.fonts.bodySemiBold, color: t.colors.brand }}>
                Switch to <Text style={{ fontFamily: t.fonts.bodyBold, color: t.colors.brand }}>List</Text> to add many items in one request
              </Text>
            </Pressable>
          ) : null}

          {/* Category */}
          <View>
            <Label>CATEGORY</Label>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {categories.map(c => (
                <Pill key={c.id} label={c.name} selected={categoryId === c.id} onPress={() => setCategoryId(c.id)} />
              ))}
            </View>
          </View>

          {/* Pharmacy — prescription (same conditional pattern as My Garage) */}
          {isPharmacy ? (
            <View>
              <Label hint="— required">UPLOAD PRESCRIPTION</Label>
              <PhotoPicker uri={prescriptionUri} busy={prescriptionBusy} onPicked={onPrescription} />
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: t.colors.brandSoft, borderRadius: 8, paddingVertical: 5, paddingHorizontal: 10 }}>
                  <Icon name={prescriptionUrl ? 'check-circle' : 'file'} size={14} color={t.colors.brandDark} strokeWidth={2} />
                  <Text style={{ fontSize: 11.5, fontFamily: t.fonts.bodyBold, color: t.colors.brandDark }}>Valid prescription</Text>
                </View>
              </View>
              <Text style={{ fontSize: 12, color: t.colors.textMuted, marginTop: 8, lineHeight: 17 }}>
                Some medicines need a valid prescription.
              </Text>
            </View>
          ) : null}

          {/* Quality preference — Auto Parts only */}
          {vehicleRequired ? (
            <View>
              <Label>QUALITY PREFERENCE</Label>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {QUALITY.map(q => (
                  <Pill key={q.key} label={q.label} selected={quality === q.key} onPress={() => setQuality(q.key)} />
                ))}
              </View>
            </View>
          ) : (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: -4, marginHorizontal: 2 }}>
              <Icon name="info" size={14} color={t.colors.borderStrong} strokeWidth={2} />
              <Text style={{ flex: 1, fontSize: 11.5, color: t.colors.textFaint }}>
                Vehicle & quality (Genuine/OEM) options appear for Auto Parts.
              </Text>
            </View>
          )}

          {/* Note */}
          <View>
            <Label hint="— optional">NOTE</Label>
            <TextField placeholder="Anything shops should know" value={note} onChangeText={setNote} multiline />
          </View>

          {/* Pickup area */}
          <View>
            <Label>PICKUP AREA</Label>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 12,
                backgroundColor: t.colors.surface,
                borderWidth: 1,
                borderColor: t.colors.border,
                borderRadius: 13,
                paddingHorizontal: 14,
                paddingVertical: 13,
              }}>
              <Icon name="pin" size={19} color={t.colors.brand} strokeWidth={2.2} />
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 14.5, fontFamily: t.fonts.bodySemiBold, color: t.colors.text }}>{area}</Text>
                <Text style={{ fontSize: 12, color: t.colors.textFaint, marginTop: 1 }}>
                  Shops within {DEFAULT_LOCATION.geo ? '~3 km' : 'your area'}
                </Text>
              </View>
            </View>
          </View>

          {/* Reaching shops */}
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 12,
              backgroundColor: t.colors.brandSoft,
              borderWidth: 1,
              borderColor: '#CDE7E0',
              borderRadius: 14,
              paddingHorizontal: 15,
              paddingVertical: 14,
            }}>
            <View style={{ flexDirection: 'row' }}>
              <View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: t.colors.brand, borderWidth: 2, borderColor: t.colors.brandSoft }} />
              <View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: t.colors.accent, borderWidth: 2, borderColor: t.colors.brandSoft, marginLeft: -9 }} />
              <View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: t.colors.brandDark, borderWidth: 2, borderColor: t.colors.brandSoft, marginLeft: -9 }} />
            </View>
            <Text style={{ flex: 1, fontSize: 13.5, color: t.colors.brandDark, lineHeight: 18 }}>
              <Text style={{ fontSize: 13.5, fontFamily: t.fonts.bodyBold, color: t.colors.brandDark }}>
                Reaching shops near you.
              </Text>{' '}
              Free — most reply within 10 min.
            </Text>
          </View>

          {error ? <Text style={{ fontSize: 13, color: t.colors.danger }}>{error}</Text> : null}
        </ScrollView>

        {/* Sticky footer */}
        <View
          style={{
            paddingHorizontal: 16,
            paddingTop: 12,
            paddingBottom: insets.bottom + 14,
            backgroundColor: t.colors.surface,
            borderTopWidth: 1,
            borderTopColor: t.colors.border,
          }}>
          <Button
            label="Ask nearby shops"
            onPress={submit}
            loading={submitting}
            disabled={!canSubmit}
            style={{
              borderRadius: 15,
              height: 54,
              shadowColor: t.colors.brand,
              shadowOpacity: 0.3,
              shadowRadius: 16,
              shadowOffset: { width: 0, height: 10 },
              elevation: 4,
            }}
          />
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}
