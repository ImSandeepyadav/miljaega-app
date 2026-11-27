/**
 * GarageManager — My Garage vehicle CRUD (A13). Streams the user's bikes and
 * supports add / edit / delete via client Firestore (api.*Vehicle).
 */
import React, { useEffect, useState } from 'react';
import { View, Pressable } from 'react-native';
import { useTheme } from '../theme';
import { Text } from './Text';
import { Card } from './Card';
import { Button } from './Button';
import { TextField } from './TextField';
import { Divider } from './Layout';
import { api } from '../api';
import type { VehicleDoc } from '../api/types';

export function GarageManager({ uid }: { uid: string }) {
  const t = useTheme();
  const [vehicles, setVehicles] = useState<VehicleDoc[]>([]);
  const [editingId, setEditingId] = useState<string | 'new'>();
  const [make, setMake] = useState('');
  const [model, setModel] = useState('');
  const [year, setYear] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => api.streamVehicles(uid, setVehicles), [uid]);

  const open = (v?: VehicleDoc) => {
    setEditingId(v ? v.id : 'new');
    setMake(v?.make ?? '');
    setModel(v?.model ?? '');
    setYear(v?.year ? String(v.year) : '');
  };
  const close = () => {
    setEditingId(undefined);
    setMake('');
    setModel('');
    setYear('');
  };

  const save = async () => {
    if (!make.trim() || !model.trim()) return;
    setBusy(true);
    try {
      const payload = {
        make: make.trim(),
        model: model.trim(),
        ...(year.trim() ? { year: Number(year.trim()) } : {}),
        label: `${make.trim()} ${model.trim()}`,
      };
      if (editingId && editingId !== 'new') await api.updateVehicle(uid, editingId, payload);
      else await api.addVehicle(uid, payload);
      close();
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={{ gap: t.spacing.sm }}>
      {vehicles.length > 0 ? (
        <Card>
          {vehicles.map((v, i) => (
            <View key={v.id}>
              {i > 0 ? <Divider /> : null}
              <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: t.spacing.sm }}>
                <Pressable style={{ flex: 1 }} onPress={() => open(v)}>
                  <Text variant="bodyMedium">{v.label ?? `${v.make} ${v.model}`}</Text>
                  {v.year ? (
                    <Text variant="caption" color="textFaint">
                      {v.year}
                    </Text>
                  ) : null}
                </Pressable>
                <Pressable onPress={() => api.deleteVehicle(uid, v.id)} hitSlop={8}>
                  <Text variant="label" color="danger">
                    Remove
                  </Text>
                </Pressable>
              </View>
            </View>
          ))}
        </Card>
      ) : (
        <Text variant="body" color="textMuted">
          No bikes yet. Add one so shops know what fits.
        </Text>
      )}

      {editingId ? (
        <Card>
          <Text variant="h3">{editingId === 'new' ? 'Add a bike' : 'Edit bike'}</Text>
          <View style={{ gap: t.spacing.sm, marginTop: t.spacing.sm }}>
            <TextField label="Make" placeholder="e.g. Hero" value={make} onChangeText={setMake} />
            <TextField label="Model" placeholder="e.g. Splendor" value={model} onChangeText={setModel} />
            <TextField
              label="Year (optional)"
              placeholder="e.g. 2019"
              keyboardType="number-pad"
              value={year}
              onChangeText={d => setYear(d.replace(/[^0-9]/g, '').slice(0, 4))}
            />
            <View style={{ flexDirection: 'row', gap: t.spacing.sm }}>
              <View style={{ flex: 1 }}>
                <Button label="Cancel" onPress={close} variant="ghost" size="md" />
              </View>
              <View style={{ flex: 1 }}>
                <Button label="Save" onPress={save} loading={busy} disabled={!make.trim() || !model.trim()} size="md" />
              </View>
            </View>
          </View>
        </Card>
      ) : (
        <Button label="＋ Add a bike" onPress={() => open()} variant="secondary" size="md" />
      )}
    </View>
  );
}
