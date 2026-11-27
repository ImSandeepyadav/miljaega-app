/**
 * VehiclePicker — pick a bike from My Garage or quick-add one (A3). Streams the
 * user's vehicles and reports the chosen {make,model,year} via onChange.
 */
import React, { useEffect, useState } from 'react';
import { View, ScrollView } from 'react-native';
import { useTheme } from '../theme';
import { Text } from './Text';
import { Chip } from './Chip';
import { TextField } from './TextField';
import { Button } from './Button';
import { api } from '../api';
import type { Vehicle, VehicleDoc } from '../api/types';

interface Props {
  uid: string;
  selectedId?: string;
  onChange: (vehicle: Vehicle, id?: string) => void;
}

export function VehiclePicker({ uid, selectedId, onChange }: Props) {
  const t = useTheme();
  const [vehicles, setVehicles] = useState<VehicleDoc[]>([]);
  const [adding, setAdding] = useState(false);
  const [make, setMake] = useState('');
  const [model, setModel] = useState('');
  const [year, setYear] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => api.streamVehicles(uid, setVehicles), [uid]);

  const add = async () => {
    if (!make.trim() || !model.trim()) return;
    setBusy(true);
    try {
      const v: Vehicle = {
        make: make.trim(),
        model: model.trim(),
        ...(year.trim() ? { year: Number(year.trim()) } : {}),
      };
      const { id } = await api.addVehicle(uid, { ...v, label: `${v.make} ${v.model}` });
      setAdding(false);
      setMake('');
      setModel('');
      setYear('');
      onChange(v, id);
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={{ gap: t.spacing.sm }}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: t.spacing.sm }}>
        {vehicles.map(v => (
          <Chip
            key={v.id}
            label={v.label ?? `${v.make} ${v.model}`}
            selected={selectedId === v.id}
            onPress={() => onChange({ make: v.make, model: v.model, year: v.year }, v.id)}
          />
        ))}
        <Chip label="＋ Add bike" onPress={() => setAdding(a => !a)} />
      </ScrollView>

      {adding ? (
        <View style={{ gap: t.spacing.sm, marginTop: t.spacing.xs }}>
          <TextField label="Make" placeholder="e.g. Hero" value={make} onChangeText={setMake} />
          <TextField label="Model" placeholder="e.g. Splendor" value={model} onChangeText={setModel} />
          <TextField
            label="Year (optional)"
            placeholder="e.g. 2019"
            keyboardType="number-pad"
            value={year}
            onChangeText={d => setYear(d.replace(/[^0-9]/g, '').slice(0, 4))}
          />
          <Button label="Add bike" onPress={add} loading={busy} disabled={!make.trim() || !model.trim()} size="md" />
        </View>
      ) : null}

      {vehicles.length === 0 && !adding ? (
        <Text variant="caption" color="textFaint">
          No bikes yet — add one so shops know what fits.
        </Text>
      ) : null}
    </View>
  );
}
