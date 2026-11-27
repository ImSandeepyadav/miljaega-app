/**
 * PhotoPicker — capture or choose a part photo (A3). Emits the picked local URI;
 * the screen handles upload (Storage) + identifyPart. Shows a preview once set.
 */
import React, { useState } from 'react';
import { View, Image, Pressable, ActivityIndicator } from 'react-native';
import {
  launchCamera,
  launchImageLibrary,
  type ImagePickerResponse,
} from 'react-native-image-picker';
import { useTheme } from '../theme';
import { Text } from './Text';

interface Props {
  uri?: string;
  busy?: boolean;
  onPicked: (uri: string) => void;
}

export function PhotoPicker({ uri, busy, onPicked }: Props) {
  const t = useTheme();
  const [choosing, setChoosing] = useState(false);

  const handle = (res: ImagePickerResponse) => {
    setChoosing(false);
    const picked = res.assets?.[0]?.uri;
    if (picked) onPicked(picked);
  };

  const box = {
    height: 160,
    borderRadius: t.radius.lg,
    borderWidth: 1,
    borderColor: t.colors.borderStrong,
    borderStyle: 'dashed' as const,
    backgroundColor: t.colors.surfaceAlt,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    overflow: 'hidden' as const,
  };

  if (uri) {
    return (
      <Pressable onPress={() => setChoosing(true)} style={box}>
        <Image source={{ uri }} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
        {busy ? (
          <View
            style={{
              position: 'absolute',
              inset: 0,
              backgroundColor: '#00000055',
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            <ActivityIndicator color={t.colors.onDark} />
          </View>
        ) : null}
      </Pressable>
    );
  }

  if (choosing) {
    return (
      <View style={[box, { flexDirection: 'row', gap: t.spacing.lg, borderStyle: 'solid' }]}>
        <Pressable onPress={() => launchCamera({ mediaType: 'photo' }, handle)} style={{ alignItems: 'center', gap: 4 }}>
          <Text style={{ fontSize: 30 }}>📷</Text>
          <Text variant="label" color="brand">Camera</Text>
        </Pressable>
        <Pressable onPress={() => launchImageLibrary({ mediaType: 'photo' }, handle)} style={{ alignItems: 'center', gap: 4 }}>
          <Text style={{ fontSize: 30 }}>🖼️</Text>
          <Text variant="label" color="brand">Gallery</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <Pressable onPress={() => setChoosing(true)} style={box}>
      <Text style={{ fontSize: 30 }}>📸</Text>
      <Text variant="label" color="textMuted">Add a photo</Text>
      <Text variant="caption" color="textFaint">Helps shops match it faster</Text>
    </Pressable>
  );
}
