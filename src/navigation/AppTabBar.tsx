/**
 * AppTabBar — custom bottom tab bar matching the MilJaega design: white bar with
 * a hairline top border, line icons (Icon), a tiny label, and an optional raised
 * center FAB. Pure presentation over the existing tab routes — no navigation
 * structure changes; the FAB only triggers an existing navigate() action.
 */
import React from 'react';
import { View, Pressable } from 'react-native';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme';
import { Text, Icon } from '../components';

export interface TabMeta {
  icon: string; // Icon name
  label: string;
}

interface Fab {
  icon: string;
  onPress: () => void;
}

export function makeTabBar(icons: Record<string, TabMeta>, fab?: Fab) {
  return function AppTabBar({ state, navigation }: BottomTabBarProps) {
    const t = useTheme();
    const insets = useSafeAreaInsets();

    const items = state.routes.map((route, index) => {
      const focused = state.index === index;
      const meta = icons[route.name] ?? { icon: 'circle', label: route.name };
      const color = focused ? t.colors.brand : t.colors.textFaint;
      const onPress = () => {
        const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
        if (!focused && !event.defaultPrevented) navigation.navigate(route.name);
      };
      return (
        <Pressable
          key={route.key}
          onPress={onPress}
          style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3, paddingVertical: 2 }}>
          <Icon name={meta.icon} size={22} color={color} strokeWidth={2} />
          <Text variant="caption" weightColor={color} style={{ fontSize: 10, fontFamily: t.fonts[focused ? 'bodySemiBold' : 'bodyMedium'] }}>
            {meta.label}
          </Text>
        </Pressable>
      );
    });

    // Insert the FAB in the middle if provided
    let content: React.ReactNode;
    if (fab) {
      const mid = Math.ceil(items.length / 2);
      const left = items.slice(0, mid);
      const right = items.slice(mid);
      content = (
        <>
          {left}
          <View style={{ flex: 1, alignItems: 'center' }}>
            <Pressable
              onPress={fab.onPress}
              style={{
                width: 54,
                height: 54,
                borderRadius: 27,
                backgroundColor: t.colors.brand,
                alignItems: 'center',
                justifyContent: 'center',
                marginTop: -24,
                borderWidth: 4,
                borderColor: t.colors.surface,
                shadowColor: t.colors.brand,
                shadowOpacity: 0.4,
                shadowRadius: 12,
                shadowOffset: { width: 0, height: 8 },
                elevation: 8,
              }}>
              <Icon name={fab.icon} size={24} color={t.colors.onBrand} strokeWidth={2.4} />
            </Pressable>
          </View>
          {right}
        </>
      );
    } else {
      content = items;
    }

    return (
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-around',
          backgroundColor: t.colors.surface,
          borderTopWidth: 1,
          borderTopColor: t.colors.border,
          paddingTop: 9,
          paddingBottom: Math.max(insets.bottom, 10),
        }}>
        {content}
      </View>
    );
  };
}
