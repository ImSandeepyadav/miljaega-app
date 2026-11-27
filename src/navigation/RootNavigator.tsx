import React from 'react';
import {
  NavigationContainer,
  DefaultTheme,
  type Theme as NavTheme,
} from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { RootStackParamList } from './types';
import { useSession } from '../store/session';
import { ThemeContext, customerTheme, shopTheme, type Theme } from '../theme';
import { AuthNavigator } from './AuthNavigator';
import { CustomerNavigator } from './CustomerNavigator';
import { ShopNavigator } from './ShopNavigator';

const Stack = createNativeStackNavigator<RootStackParamList>();

function navTheme(t: Theme): NavTheme {
  return {
    ...DefaultTheme,
    dark: t.mode === 'shop',
    colors: {
      ...DefaultTheme.colors,
      primary: t.colors.brand,
      background: t.colors.bg,
      card: t.colors.surface,
      text: t.colors.text,
      border: t.colors.border,
      notification: t.colors.danger,
    },
  };
}

export function RootNavigator() {
  const uid = useSession(s => s.uid);
  const hasProfile = useSession(s => s.hasProfile);
  const mode = useSession(s => s.mode);
  const theme: Theme = mode === 'shop' ? shopTheme : customerTheme;
  const signedIn = uid != null && hasProfile;

  return (
    <ThemeContext.Provider value={theme}>
      <NavigationContainer theme={navTheme(theme)}>
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          {!signedIn ? (
            <Stack.Screen name="Auth" component={AuthNavigator} />
          ) : mode === 'shop' ? (
            <Stack.Screen name="Shop" component={ShopNavigator} />
          ) : (
            <Stack.Screen name="Customer" component={CustomerNavigator} />
          )}
        </Stack.Navigator>
      </NavigationContainer>
    </ThemeContext.Provider>
  );
}
